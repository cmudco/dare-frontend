import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Bundle the real session module and request layer; replace only axios.
const bundle = await build({
  stdin: {
    contents: `
      export * from './src/utils/authTokens';
      export { baseRequest } from './src/utils/requests';
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  define: {
    'import.meta.env': JSON.stringify({ VITE_APP_ENVIRONMENT: 'local' }),
  },
  plugins: [
    {
      name: 'fake-axios',
      setup(builder) {
        builder.onResolve({ filter: /^axios$/ }, () => ({
          path: 'axios',
          namespace: 'test',
        }))
        builder.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          contents: `
            export class AxiosError extends Error {
              isAxiosError = true
              constructor(status) {
                super(status ? 'HTTP ' + status : 'Network Error')
                if (status) this.response = { status, data: {} }
              }
            }
            export const isAxiosError = (error) => error?.isAxiosError === true
            const send = async (request) => {
              const { status, data } = await globalThis.backend(request)
              const accepted =
                request.validateStatus ?? ((code) => code >= 200 && code < 300)
              if (!status || !accepted(status)) throw new AxiosError(status)
              return { status, data, headers: {} }
            }
            const axios = (request) => send(request)
            axios.post = (url, data, options) =>
              send({ url, data, method: 'POST', ...options })
            axios.isAxiosError = isAxiosError
            export default axios
          `,
          loader: 'js',
        }))
      },
    },
  ],
})

const store = new Map()
globalThis.localStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
}
let lockTail = Promise.resolve()
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: {
    locks: {
      request: (_name, task) => {
        const run = lockTail.then(task)
        lockTail = run.catch(() => undefined)
        return run
      },
    },
  },
})

let tabs = 0
/** Each import is a separate module instance, so it behaves as its own tab. */
const openTab = () =>
  import(
    `data:text/javascript;base64,${Buffer.from(
      `${bundle.outputFiles[0].text}\n// tab ${(tabs += 1)}`
    ).toString('base64')}`
  )

// The backend's side: whose session the browser's cookie holds, and every call.
let cookie, calls, refused, gates, offline, issued, logoutStatus
const tokenFor = (account, iat = Date.now() / 1000) => {
  const claims = { account, iat, exp: iat + 900, n: (issued += 1) }
  return `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`
}
const accountOf = (token) =>
  JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).account

beforeEach(() => {
  store.clear()
  cookie = null
  calls = []
  refused = new Set()
  gates = {}
  offline = false
  issued = 0
  logoutStatus = 200
  globalThis.backend = async ({ url, method, headers, data }) => {
    const path = url.replace(/^.*\/(dj-rest-auth|api)\//, '')
    const bearer = headers?.Authorization?.slice('Bearer '.length)
    calls.push({ path, method, account: bearer && accountOf(bearer) })
    // Decided on arrival, delivered when the gate opens, as on a slow network.
    const answer = answerFor(path, bearer, data)
    await gates[path]
    if (offline) return {}
    answer.setCookie?.()
    return answer
  }
})

const answerFor = (path, bearer, data) => {
  if (path === 'login/')
    return {
      status: 200,
      data: { access: tokenFor(data.account) },
      setCookie: () => (cookie = data.account),
    }
  if (path === 'token/refresh/') {
    const account = cookie
    return account
      ? {
          status: 200,
          data: { access: tokenFor(account) },
          setCookie: () => (cookie = account),
        }
      : { status: 401 }
  }
  if (path === 'logout/')
    return logoutStatus === 200
      ? { status: 200, setCookie: () => (cookie = null) }
      : { status: logoutStatus }
  return { status: !bearer || refused.has(bearer) ? 401 : 200, data: 'ok' }
}

const gate = (path) => {
  let open
  gates[path] = new Promise((resolve) => (open = resolve))
  return () => {
    delete gates[path]
    open()
  }
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))
const count = (path) => calls.filter((call) => call.path === path).length
const login = (tab, account) =>
  tab.signIn(() =>
    tab.baseRequest({
      url: 'api/dj-rest-auth/login/',
      method: 'POST',
      data: { account },
      includeAuthToken: false,
    })
  )

test('no credential reaches localStorage, and a reload renews from the cookie', async () => {
  const tab = await openTab()
  const { access } = await login(tab, 'ada')
  assert.ok(![...store.values()].some((value) => value.includes(access)))

  const reloaded = await openTab()
  assert.equal(accountOf(await reloaded.accessToken()), 'ada')
  assert.equal(count('token/refresh/'), 1)
})

test('requests refused together share one renewal and are each retried once', async () => {
  const tab = await openTab()
  const { access } = await login(tab, 'ada')
  refused.add(access)

  await Promise.all(
    [1, 2, 3, 4].map(() => tab.baseRequest({ url: 'api/files/' }))
  )

  assert.equal(count('token/refresh/'), 1)
  assert.equal(count('files/'), 8)
})

test('a request that is refused twice is not retried again', async () => {
  const tab = await openTab()
  await login(tab, 'ada')
  refused.has = () => true

  await assert.rejects(tab.baseRequest({ url: 'api/files/' }))

  assert.equal(count('files/'), 2)
  assert.equal(count('token/refresh/'), 1)
})

test('a response that arrives after its session ended is dropped', async () => {
  const tab = await openTab()
  await login(tab, 'ada')
  const deliver = gate('files/')
  const request = tab.baseRequest({ url: 'api/files/' })
  await settle()

  await tab.signOut()
  await login(tab, 'grace')
  deliver()

  await assert.rejects(request, /signed out or switched accounts/)
  assert.equal(accountOf(await tab.accessToken()), 'grace')
})

test('a renewal that finishes after sign-out does not restore the session', async () => {
  const tab = await openTab()
  const { access } = await login(tab, 'ada')
  refused.add(access)
  const deliver = gate('token/refresh/')
  const request = tab.baseRequest({ url: 'api/files/' })
  await settle()

  const signedOut = tab.signOut()
  assert.equal(tab.hasSession(), false)
  deliver()

  await assert.rejects(request, /signed out or switched accounts/)
  await signedOut
  assert.equal(await tab.accessToken(), null)
  // The renewal rewrote the cookie, so it is revoked after, not before.
  assert.equal(calls.at(-1).path, 'logout/')
  assert.equal(cookie, null)
})

test('a refused write is not replayed under the account that signed in since', async () => {
  const tab = await openTab()
  const { access } = await login(tab, 'ada')
  refused.add(access)
  const deliver = gate('files/')
  const write = tab.baseRequest({ url: 'api/files/', method: 'DELETE' })
  await settle()

  await tab.signOut()
  await login(tab, 'grace')
  deliver()

  await assert.rejects(write, /signed out or switched accounts/)
  assert.deepEqual(
    calls.filter((call) => call.path === 'files/').map((call) => call.account),
    ['ada']
  )
})

test('a tab never acts as the account another tab switched to', async () => {
  const first = await openTab()
  await login(first, 'ada')
  const second = await openTab()
  await second.signOut()
  await login(second, 'grace')

  await assert.rejects(
    first.baseRequest({ url: 'api/files/' }),
    /signed out or switched accounts/
  )
  await first.signOut()

  assert.equal(count('files/'), 0)
  assert.equal(cookie, 'grace')
  assert.equal(second.hasSession(), true)
})

test('a refused renewal ends the session once; a network failure does not', async () => {
  const tab = await openTab()
  await login(tab, 'ada')
  const reloaded = await openTab()
  let expired = 0
  reloaded.whenSessionExpires(() => (expired += 1))

  offline = true
  await assert.rejects(reloaded.accessToken())
  assert.equal(reloaded.hasSession(), true)

  offline = false
  cookie = null
  const attempts = await Promise.allSettled([
    reloaded.accessToken(),
    reloaded.accessToken(),
  ])
  assert.ok(attempts.every(({ status }) => status === 'rejected'))
  assert.equal(expired, 1)
  assert.equal(reloaded.hasSession(), false)
  assert.equal(count('token/refresh/'), 2)
})

test('a sign-out the backend missed is completed on the next start', async () => {
  const tab = await openTab()
  await login(tab, 'ada')
  offline = true
  await assert.rejects(tab.signOut())
  assert.equal(tab.hasSession(), false)
  assert.equal(cookie, 'ada')

  offline = false
  const reloaded = await openTab()
  logoutStatus = 429
  await assert.rejects(reloaded.finishSignOut())
  logoutStatus = 200
  await reloaded.finishSignOut()
  assert.equal(cookie, null)
  await reloaded.finishSignOut()
  assert.equal(count('logout/'), 3)
})

test('a wrong device clock does not cause a renewal per request', async () => {
  const tab = await openTab()
  const anHourAgo = Date.now() / 1000 - 3600
  await tab.signIn(async () => ({ access: tokenFor('ada', anHourAgo) }))

  await tab.accessToken()
  await tab.accessToken()

  assert.equal(count('token/refresh/'), 0)
})
