/** Draws every form in a real browser, and tries what the lock forbids. */
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { after, test } from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const DRAWINGS = [
  ['visual', `bars({ rows: [["Zion", 4.9, "strong"], ["Acadia", 4]] })`],
  ['visual', `cards({ items: [{ title: "Zion", tag: "Utah", value: 1919 }] })`],
  ['visual', `timeline({ events: [[1919, "Zion opens", "In Utah", "blue"]] })`],
  ['visual', `lines({ x: [2023, 2024], series: [["Zion", [4.6, 4.9]]] })`],
  [
    'visual',
    `flow({ nodes: [{ id: "a", title: "Zion" }, { id: "b", title: "Acadia" }],
      links: [["a", "b", "drive"]] })`,
  ],
  ...[
    `{ type: "pie", data: [{ name: "Zion", value: 1 }] }`,
    `{ type: "sankey", data: [{ name: "Zion" }, { name: "Utah" }],
      links: [{ source: "Zion", target: "Utah", value: 1 }] }`,
    `{ type: "treemap", data: [{ name: "Zion", value: 1 }] }`,
    `{ type: "scatter", data: [[1, 2]], label: { show: true, formatter: "Zion" } }`,
  ].map((series) => ['visual', `chart({ option: { series: ${series} } })`]),
  [
    'page',
    `<h1>Zion</h1><div id="a"></div>
    <script>bars("#a", { rows: [["Acadia", 4]] })</script>`,
  ],
  ['slides', `pptx.addSlide().addText("Zion", { x: 1, y: 1, w: 4, h: 1 })`],
  [
    'document',
    `return new docx.Document({ sections: [{ children: [new docx.Paragraph("Zion")] }] })`,
  ],
]

/** An empty page of the same site and with its policy, as the app around a frame. */
const emptyPage = {
  name: 'empty-page',
  configureServer(server) {
    server.middlewares.use('/around', async (_, response) => {
      response.setHeader('content-type', 'text/html')
      response.end(
        await server.transformIndexHtml(
          '/around',
          '<!doctype html><head></head><body>'
        )
      )
    })
  },
}

const server = await createServer({
  plugins: [emptyPage],
  cacheDir: `${tmpdir()}/dare-frame-check`,
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  server: { port: 0 },
})
await server.listen()
const [address] = server.resolvedUrls.local
const browser = await chromium.launch({
  executablePath: process.env.FRAME_CHECKS_BROWSER,
})
after(async () => {
  await browser.close()
  await server.close()
})

/** Opens a page around one locked frame and waits until that has drawn. */
const openFrame = async (kind, source) => {
  const page = await browser.newPage()
  await page.goto(`${address}around`)
  const version = server.config.define['import.meta.env.FRAME_VERSION']
  const error = await page.evaluate(
    async ([kind, source, version]) => {
      document.cookie = 'session=secret'
      const { frameDocument } =
        await import('/src/components/Artifacts/frameDocument.ts')
      const frame = document.createElement('iframe')
      frame.sandbox = 'allow-scripts'
      frame.srcdoc = frameDocument({
        kind,
        source,
        title: 'Parks',
        tokens: { 'chart-1': 'red', background: 'white', foreground: 'black' },
        dark: false,
        folder: `${location.origin}/frame/${version}`,
      })
      return new Promise((resolve) => {
        addEventListener('message', ({ data }) => {
          if (data.type === 'dare:report') resolve(data.error)
        })
        document.body.append(frame)
      })
    },
    [kind, source, JSON.parse(version)]
  )
  return { error, frame: page.frames()[1].childFrames()[0] }
}

for (const [kind, source] of DRAWINGS) {
  test(`${kind}: ${source.slice(0, 48)}`, async () => {
    const { error, frame } = await openFrame(kind, source)
    assert.equal(error, null)
    await frame.getByText('Zion').first().waitFor({ timeout: 10_000 })
  })
}

test('the app asks no other site for a picture', async () => {
  const page = await browser.newPage()
  let asked = 0
  await page.route('https://parks.example/**', (route) => {
    asked += 1
    return route.fulfill({ path: 'public/avatar-image.svg' })
  })
  await page.goto(`${address}around`)
  const shown = await page.evaluate(() => {
    const show = (src) =>
      new Promise((resolve) => {
        const picture = new Image()
        picture.onload = () => resolve(true)
        picture.onerror = () => resolve(false)
        picture.src = src
      })
    return Promise.all(
      ['/avatar-image.svg', 'https://parks.example/?chat=secret'].map(show)
    )
  })
  assert.deepEqual(shown, [true, false])
  assert.equal(asked, 0)
})

test('nothing of the page around it is in reach', async () => {
  const { frame } = await openFrame('page', '<h1>Zion</h1>')
  const inReach = await frame.evaluate(async (address) => {
    const attempts = {
      cookie: () => document.cookie,
      storage: () => localStorage.length,
      parent: () => parent.parent.document.body,
      network: () => fetch(address, { mode: 'no-cors' }),
      webRtc: () => new RTCPeerConnection(),
    }
    const reached = []
    for (const [name, attempt] of Object.entries(attempts)) {
      await Promise.try(attempt).then(
        () => reached.push(name),
        () => {}
      )
    }
    return reached
  }, address)
  assert.deepEqual(inReach, [])
})
