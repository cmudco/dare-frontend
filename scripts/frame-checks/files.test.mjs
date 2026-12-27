import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import {
  LIGHT,
  lockedFrame,
  messagesOf,
  openFrame,
  waitForPreview,
} from './harness.mjs'

/** Comes with pptxgenjs, which packs its files with it. */
const JSZip = createRequire(import.meta.resolve('pptxgenjs'))('jszip')

const NO_PREVIEW = 'Preview not available. The download is complete.'

/** Opens a frame and waits for its preview too. */
const openPreview = async (content) => {
  const opened = await openFrame({ width: 900, ...content })
  await waitForPreview(opened.frame)
  return opened
}

const DONE = { type: 'dare:report', error: null }

test('a source that makes nothing is reported, and there is no file', async () => {
  const noSlide = 'The source must add at least one slide.'
  const cases = [
    ['slides', 'throw new Error("No data")', 'No data'],
    ['slides', 'const slides = 5', noSlide],
    ['slides', 'function build(pptx) { pptx.addSlide() }', noSlide],
    ['document', 'throw new Error("No data")', 'No data'],
    ['document', 'const a = 1', 'The source must return a docx.Document.'],
  ]
  for (const [kind, source, error] of cases) {
    const { page } = await openFrame({ kind, source })
    const messages = await messagesOf(page)
    assert.deepEqual(messages, [{ type: 'dare:report', error }], source)
  }
})

test('a preview that fails does not lose the file', async () => {
  const sources = {
    slides: 'pptx.addSlide()',
    document: 'return new docx.Document({ sections: [] })',
  }
  for (const [kind, source] of Object.entries(sources)) {
    const { page, frame } = await openPreview({
      kind,
      source: `delete window.DOMParser\n${source}`,
    })
    const messages = await messagesOf(page)
    assert.deepEqual(
      messages.map(({ type }) => type),
      ['dare:file', 'dare:report']
    )
    assert.deepEqual(messages[1], DONE)
    assert.equal(await frame.innerText('body'), NO_PREVIEW)
  }
})

test('the theme is hex, whatever way its tokens are written', async () => {
  const { frame } = await openPreview({
    kind: 'slides',
    source: `pptx.addSlide()
      .addText(JSON.stringify(theme), { x: 1, y: 1, w: 9, h: 2 })`,
    tokens: { ...LIGHT, 'brand-to': 'oklch(0.627955 0.257683 29.2339)' },
  })
  assert.deepEqual(JSON.parse(await frame.innerText('main')), {
    from: 'ee183c',
    to: 'ff0000',
    text: '0a0a0a',
    background: 'ffffff',
  })
})

/** A chart is a picture, so this notes the text that stays on its canvas. */
const NOTE_CHART_TEXT = `
  const canvas2d = CanvasRenderingContext2D.prototype
  const { clearRect, fillText } = canvas2d
  window.chartText = new Map()
  canvas2d.clearRect = function (...box) {
    window.chartText.delete(this.canvas)
    clearRect.apply(this, box)
  }
  canvas2d.fillText = function (text, x, y) {
    const before = window.chartText.get(this.canvas) ?? []
    const { x: left } = this.getTransform().transformPoint({ x, y })
    window.chartText.set(this.canvas, [...before, { text, left }])
    fillText.call(this, text, x, y)
  }`

/** Draws a deck and gives the texts of each chart, from left to right. */
const chartTexts = async (source) => {
  const { page, frame } = await openPreview({
    kind: 'slides',
    source: `${NOTE_CHART_TEXT}\n${source}`,
  })
  await frame.waitForTimeout(100)
  const texts = await frame.evaluate(() =>
    [...document.querySelectorAll('main canvas')].map((canvas) =>
      window.chartText
        .get(canvas)
        .sort((one, other) => one.left - other.left)
        .map(({ text }) => text)
    )
  )
  await page.close()
  return texts
}

test('a chart shows names and numbers like PowerPoint', async () => {
  const [bars, pie] = await chartTexts(`
    const place = { x: 1, y: 1, w: 5, h: 5, showValue: true }
    const slide = pptx.addSlide()
    slide.addChart('bar', [
      { name: 'Change', labels: ['Zion', 'Acadia'], values: [10.2, -17.6] },
    ], {
      ...place,
      dataLabelFormatCode: '+0.0"%";-0.0"%"',
      valAxisLabelFormatCode: '0"%"',
      valAxisMinVal: -20,
      valAxisMaxVal: 20,
    })
    slide.addChart('pie', [
      { name: 'Share', labels: ['Yosemite', 'Olympic'], values: [75, 25] },
    ], {
      ...place,
      x: 7,
      showPercent: false,
      dataLabelFormatCode: '0"%"',
    })`)
  const axis = ['-20%', '-10%', '0%', '10%', '20%']
  assert.deepEqual(
    bars.sort(),
    [...axis, 'Zion', 'Acadia', '+10.2%', '-17.6%'].sort()
  )
  assert.deepEqual(pie.sort(), ['25%', '75%'])
})

test('a number prints as its format code says', async () => {
  const cases = [
    ['0.0', 5.97, '6.0'],
    ['0.0%', 0.179, '17.9%'],
    ['#,##0.0,,"M"', 6250000, '6.3M'],
    ['#,##0,"K"', 6250000, '6,250K'],
    ['#,##0_);[Red](#,##0)', -625, '(625)'],
    ['0.0M', 4.5, '4.5'],
  ]
  const charts = cases.map(
    ([code, value]) => `pptx.addSlide().addChart('bar', [
      { name: 'Visits', labels: ['Zion'], values: [${value}] },
    ], { x: 1, y: 1, w: 9, h: 5, showValue: true, valAxisHidden: true,
      dataLabelFormatCode: ${JSON.stringify(code)} })`
  )
  assert.deepEqual(
    (await chartTexts(charts.join('\n'))).map((texts) => texts.sort()),
    cases.map(([, , text]) => ['Zion', text].sort())
  )
})

test('a scatter and a radar chart keep their axes', async () => {
  const [scatter, radar] = await chartTexts(`
    const place = { x: 1, y: 1, w: 9, h: 5, showValue: false }
    pptx.addSlide().addChart('scatter', [
      { name: 'Miles', values: [1, 40] },
      { name: 'Visits', values: [100, 450] },
    ], { ...place, catAxisMinVal: 0, catAxisMaxVal: 50, valAxisMinVal: 0,
      valAxisMaxVal: 500 })
    pptx.addSlide().addChart('radar', [
      { name: 'Visits', labels: ['Zion', 'Acadia', 'Olympic'], values: [1, 2, 3] },
    ], place)`)
  assert.deepEqual(
    [...new Set(scatter)].sort(),
    [
      '0',
      '10',
      '20',
      '30',
      '40',
      '50',
      '100',
      '200',
      '300',
      '400',
      '500',
    ].sort()
  )
  assert.equal(scatter.length, 12)
  for (const name of ['Zion', 'Acadia', 'Olympic']) {
    assert.ok(radar.includes(name), `${radar}`)
  }
})

test('two value axes keep their own side, limits and unit', async () => {
  const chart = (main, second) => `pptx.addSlide().addChart([
      { type: '${main}', options: {},
        data: [{ name: 'Visits', labels: ['Zion', 'Acadia'], values: [12, 4] }] },
      { type: '${second}', options: { secondaryValAxis: true, secondaryCatAxis: true },
        data: [{ name: 'Growth', labels: ['Zion', 'Acadia'], values: [80, 60] }] },
    ], { x: 1, y: 1, w: 9, h: 5, catAxes: [{}, { catAxisHidden: true }], valAxes: [
      { valAxisLabelFormatCode: '0"M"', valAxisMinVal: 0, valAxisMaxVal: 20 },
      { valAxisLabelFormatCode: '0"%"', valAxisMinVal: 0, valAxisMaxVal: 100 },
    ] })`
  const pairs = [
    ['bar', 'line'],
    ['area', 'line'],
    ['line', 'bar'],
  ]
  const charts = await chartTexts(
    pairs.map((pair) => chart(...pair)).join('\n')
  )
  charts.forEach((texts, index) => {
    const numbers = texts.filter((text) => /[M%]$/.test(text))
    const name = `${pairs[index]}: ${numbers}`
    assert.match(
      numbers.map((number) => number.at(-1)).join(''),
      /^M+%+$/,
      name
    )
    assert.ok(numbers.includes('20M') && numbers.includes('100%'), name)
    assert.ok(numbers.length < 20, name)
    assert.ok(texts.includes('Zion') && texts.includes('Acadia'), `${texts}`)
  })
})

test('a file has the title of the frame', async () => {
  for (const [kind, source] of [
    ['slides', 'pptx.addSlide()'],
    ['document', 'return new docx.Document({ title: "Draft", sections: [] })'],
  ]) {
    const { page } = await openFrame({
      kind,
      source: `document.title = 'Rent & wages'\n${source}`,
    })
    const [{ bytes }] = await messagesOf(page, 'dare:file')
    const { files } = await JSZip.loadAsync(bytes, { base64: true })
    const properties = await files['docProps/core.xml'].async('string')
    assert.match(properties, /<dc:title>Rent &amp; wages<\/dc:title>/)
    await page.close()
  }
})

/** Draws paragraphs on US Letter, with 6.5 inches of text. */
const openPages = (paragraphs) =>
  openPreview({
    kind: 'document',
    source: `
      const { Paragraph, TextRun } = docx
      const stop = (type, inches, leader) =>
        ({ type, position: inches * 1440, leader })
      const margin = { left: 1440, right: 1440 }
      const size = { width: 12240, height: 15840 }
      return new docx.Document({
        styles: { paragraphStyles: [{
          id: 'Line',
          name: 'Line',
          paragraph: { tabStops: [stop('right', 6.5, 'underscore')] },
        }] },
        sections: [{
          properties: { page: { margin, size } },
          children: [${paragraphs}],
        }],
      })`,
  })

test('neighbors with the same border are one box, as in Word', async () => {
  const { page, frame } = await openPages(`
    ...[0, 0, 720, 720].map((left) => new Paragraph({
      spacing: { after: 200 },
      indent: { left },
      border: { bottom: { style: 'single', size: 6, color: '808080' } },
    })),
    new Paragraph('It takes two-thirds.')`)
  const boxes = await frame.evaluate(() =>
    [...document.querySelectorAll('main p')].map((paragraph) => {
      const { top, bottom } = paragraph.getBoundingClientRect()
      const line = getComputedStyle(paragraph).borderBottomStyle
      return { top, bottom, line }
    })
  )
  assert.deepEqual(
    boxes.map(({ line }) => line),
    ['none', 'solid', 'none', 'solid', 'none']
  )
  const [first, second, third] = boxes
  assert.equal(first.bottom, second.top)
  assert.ok(second.top - first.top > 25, 'with the space between them')
  assert.ok(second.bottom < third.top)
  await page.close()
})

test('a tab reaches its stop, with the line that Word draws', async () => {
  const { page, frame } = await openPages(`
    new Paragraph({ style: 'Line', children: [new TextRun('Name:\\t')] }),
    new Paragraph({
      tabStops: [
        stop('left', 3, 'underscore'),
        stop('left', 3.5),
        stop('right', 6.5, 'dot'),
      ],
      children: [new TextRun('Name:\\t\\tDate:\\t2024')],
    }),
    new Paragraph({ children: [
      new TextRun({ text: '\\t\\t', underline: {} }),
      new TextRun('Two tabs'),
    ] }),
    new Paragraph({
      tabStops: [stop('center', 3)],
      children: [new TextRun('\\tMiddle')],
    })`)
  const [tabs, middle, year] = await frame.evaluate(() => {
    const { left } = document.querySelector('main p').getBoundingClientRect()
    const inches = (pixels) => Math.round((pixels - left) / 9.6) / 10
    const boxAfter = (tab) => {
      const text = document.createRange()
      text.selectNodeContents(tab.closest('p'))
      text.setStartAfter(tab)
      return text.getBoundingClientRect()
    }
    const all = [...document.querySelectorAll('main .tab')]
    const centered = boxAfter(all.at(-1))
    return [
      all.map((tab) => [
        getComputedStyle(tab).borderBottomStyle,
        inches(tab.getBoundingClientRect().right),
      ]),
      inches((centered.left + centered.right) / 2),
      inches(boxAfter(all[3]).right),
    ]
  })
  assert.deepEqual(tabs.slice(0, 3), [
    ['solid', 6.5],
    ['solid', 3],
    ['none', 3.5],
  ])
  assert.equal(tabs[3][0], 'dotted')
  assert.deepEqual(tabs.slice(4, 6), [
    ['solid', 0.5],
    ['solid', 1],
  ])
  assert.deepEqual([middle, year], [3, 6.5])
  await page.close()
})

test('a link in a preview leads nowhere', async () => {
  const sources = {
    slides: `const link = { text: 'Zion', options: { hyperlink: { url: 'https://parks.example.org' } } }
      pptx.addSlide().addText([link], { x: 1, y: 1, w: 5, h: 1 })`,
    document: `const link = new docx.ExternalHyperlink({
        link: 'https://parks.example.org', children: [new docx.TextRun('Zion')] })
      return new docx.Document({ sections: [{ children: [
        new docx.Paragraph({ children: [link] })] }] })`,
  }
  for (const [kind, source] of Object.entries(sources)) {
    const { page, frame } = await openPreview({ kind, source })
    await frame.getByText('Zion').click()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    assert.equal(lockedFrame(page).url(), 'about:srcdoc', kind)
    assert.equal(await frame.locator('main a:any-link').count(), 0, kind)
  }
})

test('paper shrinks to a narrow panel and never grows', async () => {
  const sources = {
    slides: 'pptx.addSlide()',
    document: 'return new docx.Document({ sections: [{ children: [] }] })',
  }
  for (const [kind, source] of Object.entries(sources)) {
    const { page, frame } = await openPreview({ kind, source, width: 1600 })
    const widths = () =>
      frame.evaluate(() => [
        document.querySelector('main').getBoundingClientRect().width,
        document.documentElement.scrollWidth,
      ])
    const [natural] = await widths()
    assert.ok(natural < 1600)
    await page.setViewportSize({ width: 380, height: 700 })
    await page.waitForTimeout(100)
    assert.deepEqual((await widths()).map(Math.round), [380, 380])
    assert.deepEqual(await messagesOf(page, 'dare:size'), [])
  }
})

test('the report does not wait for a frame that is off screen', async () => {
  const { page, frame, error } = await openFrame({
    kind: 'slides',
    source: `pptx.addSlide().addChart('bar', [
      { name: 'Visits', labels: ['Zion'], values: [5] },
    ], { x: 1, y: 1, w: 9, h: 5 })`,
    width: 380,
    frameStyle: 'display: none',
  })
  assert.equal(error, null)
  assert.equal(await frame.locator('main[aria-busy="true"]').count(), 1)
  await page.evaluate(() => {
    document.querySelector('iframe').style.display = 'block'
  })
  await waitForPreview(frame)
  await page.waitForTimeout(100)
  const width = await frame.evaluate(
    () => document.querySelector('main').getBoundingClientRect().width
  )
  assert.equal(Math.round(width), 380)
})

test('text in a missing Office font does not turn into Times', async () => {
  const { frame } = await openPreview({
    kind: 'document',
    source: `const run = new docx.TextRun({ text: 'Zion', font: 'Aptos Display' })
    return new docx.Document({
      styles: { default: { document: { run: { font: 'Calibri' } } } },
      sections: [{ children: [
        new docx.Paragraph('Acadia'),
        new docx.Paragraph({ children: [run] }),
      ] }],
    })`,
  })
  const fonts = await frame.evaluate(() =>
    [...document.querySelectorAll('main p span')].map(
      (run) => getComputedStyle(run).fontFamily
    )
  )
  assert.deepEqual(fonts, [
    'Calibri, sans-serif',
    '"Aptos Display", sans-serif',
  ])
})
