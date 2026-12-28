import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Bundle the real upload commands with the real session; replace only axios.
const bundle = await build({
  stdin: {
    contents: `
      export * from './src/utils/authTokens';
      export { uploadNewFile, uploadFolder } from './src/redux/asyncThunks/file';
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  tsconfig: fileURLToPath(new URL('../tsconfig.app.json', import.meta.url)),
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
            }
            export const isAxiosError = (error) => error?.isAxiosError === true
            const axios = (request) => globalThis.backend(request, AxiosError)
            axios.isAxiosError = isAxiosError
            export default axios
          `,
          loader: 'js',
        }))
      },
    },
  ],
})

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url')
const tokenFor = (account) => `x.${encode({ account, iat: 0, exp: 3600 })}.x`

let app
let batches
let duringBatch

beforeEach(async () => {
  const stored = new Map()
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  }
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { locks: { request: (_name, task) => task() } },
  })
  batches = []
  duringBatch = async () => {}
  globalThis.backend = async ({ url, data, headers }, AxiosError) => {
    if (url.endsWith('/api/folders/')) return { data: { id: 9 }, headers: {} }
    const names = data.getAll('names')
    batches.push({ names, account: accountOf(headers.Authorization) })
    if ((await duringBatch(batches.length)) === 'fail')
      throw new AxiosError('HTTP 504')
    return { data: names.map((name) => ({ id: name, name })), headers: {} }
  }
  const code = Buffer.from(bundle.outputFiles[0].text).toString('base64')
  app = await import(`data:text/javascript;base64,${code}#${Math.random()}`)
  await signIn('ada')
})

const accountOf = (authorization) =>
  JSON.parse(Buffer.from(authorization.split('.')[1], 'base64url')).account
const signIn = (account) =>
  app.signIn(async () => ({ access: tokenFor(account) }))
const files = Array.from({ length: 12 }, (_, i) => new File(['x'], `${i}.txt`))
const run = (thunk) =>
  thunk(
    () => {},
    () => ({}),
    undefined
  )

test('a failed batch does not stop the others, and only its files are reported', async () => {
  duringBatch = async (batch) => (batch === 2 ? 'fail' : undefined)

  const { payload } = await run(app.uploadNewFile({ files, tags: [] }))

  assert.equal(batches.length, 3)
  assert.deepEqual(payload.failedPositions, [5, 6, 7, 8, 9])
  assert.equal(payload.uploaded.length, 7)
})

for (const outcome of ['ok', 'fail'])
  test(`no file reaches the next account when a batch ends with ${outcome}`, async () => {
    duringBatch = async () => {
      app.endSession()
      await signIn('grace')
      return outcome
    }

    const { meta } = await run(app.uploadNewFile({ files, tags: [] }))

    assert.equal(meta.requestStatus, 'rejected')
    assert.deepEqual(
      batches.map((batch) => batch.account),
      ['ada']
    )
  })

test('a folder upload also stops when someone else signs in', async () => {
  duringBatch = async () => {
    app.endSession()
    await signIn('grace')
  }
  const many = Array.from(
    { length: 150 },
    (_, i) => new File(['x'], `${i}.txt`)
  )

  await run(app.uploadFolder({ files: many, folderName: 'Notes' }))

  assert.deepEqual(
    batches.map((batch) => batch.account),
    ['ada']
  )
})
