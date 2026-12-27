import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { frameVersion } from '../frame-parts.mjs'
import { importSource } from '../import-source.mjs'

const served = fileURLToPath(new URL('../../public', import.meta.url))
const { frameDocument } = await importSource(
  "export { frameDocument } from './components/Artifacts/frameDocument'"
)

export const LIGHT = {
  background: 'hsl(0 0% 100%)',
  foreground: 'hsl(0 0% 3.9%)',
  card: 'hsl(0 0% 100%)',
  muted: 'hsl(0 0% 96.1%)',
  'muted-foreground': 'hsl(0 0% 45.1%)',
  border: 'hsl(0 0% 89.8%)',
  primary: 'hsl(0 0% 9%)',
  'primary-foreground': 'hsl(0 0% 98%)',
  'chart-1': '#e0163a',
  'chart-2': '#1d5fb0',
  'chart-3': '#c08400',
  'chart-4': '#0f8f7e',
  'chart-5': '#8c3b5e',
  'brand-from': '#ee183c',
  'brand-to': '#023572',
}
export const DARK = {
  background: 'hsl(210 94% 4%)',
  foreground: 'hsl(0 0% 100%)',
  card: 'hsl(214 60% 8%)',
  muted: 'hsl(214 55% 11%)',
  'muted-foreground': 'hsl(200 6% 74%)',
  border: 'hsl(0 0% 100% / 0.15)',
  primary: 'hsl(348 88% 52%)',
  'primary-foreground': 'hsl(0 0% 100%)',
  // Some themes of DARE are written in oklch.
  'chart-1': 'oklch(0.62 0.24 20)',
  'chart-2': 'hsl(214 90% 60%)',
  'chart-3': 'hsl(173 58% 45%)',
  'chart-4': 'hsl(43 74% 60%)',
  'chart-5': 'hsl(280 65% 60%)',
  'brand-from': '#ee183c',
  'brand-to': '#023572',
}

const PARENT_PAGE = `<!doctype html><body style="margin: 0"><script>
  document.cookie = 'session=secret'
  localStorage.setItem('session', 'secret')
  const messages = []
  const frame = document.createElement('iframe')
  frame.sandbox = 'allow-scripts'
  frame.style = 'display: block; width: 100%; height: 700px; border: 0'
  addEventListener('message', ({ source, data }) => {
    if (source !== frame.contentWindow.frames[0]) return
    messages.push(data)
    if (data.type === 'dare:size') frame.style.height = data.height + 'px'
  })
</script>`

/** Every address that a browser has asked for. */
export const requests = []
const server = http.createServer(async ({ url }, response) => {
  requests.push(url)
  const isPart = /^\/frame\/\w+\/\w+\.js$/.test(url)
  response.setHeader('content-type', isPart ? 'text/javascript' : 'text/html')
  response.end(isPart ? await readFile(served + url) : PARENT_PAGE)
})
await new Promise((listening) => server.listen(0, '127.0.0.1', listening))
export const origin = `http://127.0.0.1:${server.address().port}`
const folder = `${origin}/frame/${frameVersion()}`

/**
 * The browser of playwright-core, which is installed once with
 * npx playwright-core install chromium-headless-shell, or any other Chromium.
 */
const browser = await chromium.launch({
  executablePath: process.env.FRAME_CHECKS_BROWSER,
})
export const context = await browser.newContext({ deviceScaleFactor: 2 })
context.setDefaultTimeout(15_000)

after(async () => {
  await browser.close()
  server.close()
})

export const waitForMessages = (page, type, count = 1) =>
  page.waitForFunction(
    ([wanted, least]) =>
      messages.filter((message) => message.type === wanted).length >= least,
    [type, count]
  )

/** What the frame has said, with bytes as base64. */
export const messagesOf = (page, type) =>
  page.evaluate(
    (wanted) =>
      messages
        .filter((message) => !wanted || message.type === wanted)
        .map((message) =>
          message.bytes
            ? {
                ...message,
                bytes: new Uint8Array(message.bytes).toBase64(),
              }
            : message
        ),
    type
  )

/** Asks the frame for something, as only the page around it may. */
export const ask = (page, request) =>
  page.evaluate(
    (asked) => frame.contentWindow.frames[0].postMessage(asked, '*'),
    request
  )

/** The document in the shell. */
export const lockedFrame = (page) => page.frames()[1].childFrames()[0]

/** Opens a page around one locked frame and waits for its report. */
export const openFrame = async ({
  width = 760,
  frameStyle = '',
  changeShell = (shell) => shell,
  ...content
}) => {
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width, height: 700 })
  await page.goto(origin)
  const shell = frameDocument({
    kind: 'visual',
    title: 'Test',
    tokens: content.dark ? DARK : LIGHT,
    dark: false,
    folder,
    ...content,
  })
  await page.evaluate(
    ([srcdoc, style]) => {
      frame.srcdoc = srcdoc
      frame.style.cssText += style
      document.body.append(frame)
    },
    [changeShell(shell), frameStyle]
  )
  await waitForMessages(page, 'dare:report')
  const [{ error }] = await messagesOf(page, 'dare:report')
  return { page, frame: lockedFrame(page), error }
}

/** Slides and documents are drawn after their report. */
export const waitForPreview = (frame) =>
  frame.waitForFunction(
    () => document.querySelector('main').ariaBusy === 'false'
  )

/** Gives the frame the height of its content, so that nothing scrolls. */
export const showWhole = async (page, frame) => {
  const height = await frame.evaluate(() => {
    const { clientHeight, offsetHeight } = document.documentElement
    const scrollHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    )
    return scrollHeight > clientHeight ? scrollHeight : offsetHeight
  })
  await page.evaluate((whole) => (frame.style.height = `${whole}px`), height)
}

/** Does the same for every item, for a few of them at a time. */
export const atOnce = async (items, act) => {
  const waiting = items.values()
  const work = async () => {
    for (const item of waiting) await act(item)
  }
  await Promise.all([work(), work(), work(), work()])
}

/** What a model has written, as text so that no formatter changes it. */
export const readSource = (kind, name) =>
  readFile(new URL(`sources/${kind}/${name}.txt`, import.meta.url), 'utf8')
