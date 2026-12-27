import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSource } from './import-source.mjs'

const { frameDocument, readFrameMessage } = await importSource(`
  export { frameDocument } from './components/Artifacts/frameDocument'
  export { readFrameMessage } from './components/Artifacts/frameProtocol'
`)

const shellFor = (content) =>
  frameDocument({
    kind: 'visual',
    title: 'Parks',
    source: 'bars({ rows: [] })',
    tokens: { 'chart-1': 'red' },
    dark: false,
    folder: 'https://dare.example.org/frame/3f2a9c',
    ...content,
  })
/** The locked document, as the browser reads it from the shell. */
const documentFor = (content) =>
  shellFor(content)
    .match(/srcdoc="([^"]*)"/)[1]
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
const bodyOf = (html) => html.slice(html.indexOf('<body>') + '<body>'.length)
const scriptIn = (body) => body.match(/^<script>(.*?)<\/script/s)[1]
const partsOf = (html) =>
  [...html.matchAll(/<script src="(.*?)">/g)].map(([, src]) => src)

test('the policy comes before anything that could load or run', () => {
  const html = documentFor({})
  const policy = html.match(
    /<head>\s*<meta http-equiv="Content-Security-Policy" content="(.*?)">/
  )[1]
  assert.equal(
    policy,
    "default-src 'none'; script-src 'unsafe-inline' https://dare.example.org/frame/3f2a9c/; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; require-trusted-types-for 'script'; trusted-types default"
  )
})

test('the locked document lies in a sandbox, and may not leave it', () => {
  const [outside] = shellFor({ source: '"> <b>&quot;' }).split('srcdoc=')
  assert.match(outside, /content="frame-src 'none'"/)
  assert.match(outside, /<iframe sandbox="allow-scripts" $/)
})

test('text in a source comes through the shell as it is', () => {
  const source = `<p title="A &amp; B">"C" &quot; &amp;quot;</p>`
  assert.equal(bodyOf(documentFor({ kind: 'page', source })), source)
})

test('a message is taken only in its shape and within bounds', () => {
  const bytes = new ArrayBuffer(8)
  const cases = [
    [
      { type: 'dare:size', height: 320.5 },
      { type: 'dare:size', height: 320.5 },
    ],
    [
      { type: 'dare:size', height: 1e9 },
      { type: 'dare:size', height: 5000 },
    ],
    [{ type: 'dare:size', height: -1 }, null],
    [{ type: 'dare:size', height: '320' }, null],
    [
      { type: 'dare:report', error: null },
      { type: 'dare:report', error: null },
    ],
    [
      { type: 'dare:report', error: 'No data. '.repeat(999) },
      { type: 'dare:report', error: 'No data. '.repeat(56).slice(0, 500) },
    ],
    [{ type: 'dare:report' }, null],
    [
      { type: 'dare:file', bytes },
      { type: 'dare:file', bytes },
    ],
    [{ type: 'dare:file', bytes: 'PK' }, null],
    [
      { type: 'dare:picture', bytes: null },
      { type: 'dare:picture', bytes: null },
    ],
    [{ type: 'dare:theme' }, null],
    ['dare:report', null],
    [null, null],
  ]
  for (const [data, message] of cases) {
    assert.deepEqual(readFrameMessage(data), message)
  }
})

test('the lock takes away what could bring WebRTC back', () => {
  const window = {
    RTCPeerConnection: class {},
    webkitRTCPeerConnection: class {},
    XSLTProcessor: class {},
    trustedTypes: { createPolicy: () => {} },
  }
  const [, lock] = documentFor({}).match(/<script>(.*?)<\/script>/s)
  new Function('window', lock)(window)
  assert.deepEqual(window, {})
})

test('the root element carries kind, mode and theme', () => {
  assert.match(documentFor({}), /<html data-kind="visual" data-mode="light">/)
  assert.match(
    documentFor({ kind: 'page', dark: true, tokens: { border: 'blue' } }),
    /<html data-kind="page" data-mode="dark">[^]*:root\{--border:blue\}/
  )
})

test('a page keeps its HTML as it is', () => {
  const source = '<h1>Parks</h1><script>bars({ rows: [] })</script>'
  assert.equal(bodyOf(documentFor({ kind: 'page', source })), source)
})

test('a page cannot write a document for a child frame', () => {
  const source = '<iframe SrcDoc="<b>x</b>"></iframe>'
  const body = bodyOf(documentFor({ kind: 'page', source }))
  assert.equal(body, '<iframe SrcDoc_="<b>x</b>"></iframe>')
})

test('a visual runs its source, a file kind makes it a function body', async () => {
  const run = (kind, source) => {
    const script = scriptIn(bodyOf(documentFor({ kind, source })))
    return new Function('makeSlides', 'makeDocument', `return ${script}`)(
      (build) => build('pptx', 'theme'),
      (build) => build('docx')
    )
  }
  assert.equal(run('visual', '"parks" // done'), 'parks')
  assert.deepEqual(await run('slides', 'return await [pptx, theme] // done'), [
    'pptx',
    'theme',
  ])
  assert.equal(await run('document', 'return docx // done'), 'docx')
})

test('only the parts a source calls are loaded', () => {
  const cases = [
    ['visual', 'bars({ rows: [] })', ['core']],
    ['visual', 'chart({ option })', ['core', 'charts']],
    ['visual', 'lines({ x, series })', ['core', 'charts']],
    ['visual', 'chart ({ option })', ['core', 'charts']],
    ['visual', 'flow({ nodes, links })', ['core', 'flow']],
    ['page', '<script>flow(a); lines(b)</script>', ['core', 'charts', 'flow']],
    ['page', '<p>A workflow, an overflow and a flowchart</p>', ['core']],
    ['slides', 'pptx.addSlide().addChart(bar, data)', ['core', 'slides']],
    ['document', 'return new docx.Document({})', ['core', 'document']],
  ]
  for (const [kind, source, parts] of cases) {
    assert.deepEqual(
      partsOf(documentFor({ kind, source })),
      parts.map((part) => `https://dare.example.org/frame/3f2a9c/${part}.js`),
      source
    )
  }
})

test('text in a source cannot end its script early or keep it open', () => {
  for (const text of ['</script><b>', '</SCRIPT >', '<!-- <script></script>']) {
    const source = `return ${JSON.stringify(text)}`
    const body = bodyOf(documentFor({ source }))
    assert.equal(new Function(scriptIn(body))(), text)
    assert.equal(body.match(/<\/script/gi).length, 1)
    assert.doesNotMatch(body, /<!--/)
  }
})

test('a theme value cannot close the style element', () => {
  const html = documentFor({
    tokens: { border: 'red</style><script>alert(1)</script>' },
  })
  assert.equal(html.match(/<\/style/gi).length, 1)
  assert.doesNotMatch(html, /<script>alert/)
})
