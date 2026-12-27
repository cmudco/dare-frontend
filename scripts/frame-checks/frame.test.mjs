import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ask,
  atOnce,
  DARK,
  messagesOf,
  openFrame,
  waitForMessages,
} from './harness.mjs'

const PARKS = `bars({
  title: 'Great Smoky Mountains draws the most visitors',
  note: 'Recreation visits in 2024, in millions',
  rows: [
    ['Great Smoky Mountains', 12.19, 'strong'],
    ['Zion', 4.95],
    ['Yellowstone', 4.74],
  ],
})`

/** Runs in the browser and gives the box of every match. */
const boxesOf = (selector) =>
  [...document.querySelectorAll(selector)].map((found) =>
    found.getBoundingClientRect().toJSON()
  )

const reportOf = async (source, kind = 'visual') => {
  const { page, error } = await openFrame({ kind, source })
  await page.close()
  return error
}

test('a document reports exactly once', async () => {
  const { page, frame } = await openFrame({ source: PARKS })
  await frame.evaluate(() => {
    setTimeout(() => {
      throw new Error('late error')
    })
    Promise.reject(new Error('late rejection'))
    return new Promise((resolve) => setTimeout(resolve, 100))
  })
  assert.deepEqual(await messagesOf(page, 'dare:report'), [
    { type: 'dare:report', error: null },
  ])
})

test('the report waits for drawings that start more drawings', async () => {
  const error = await reportOf(`
    const later = (step) => new Promise((resolve) =>
      setTimeout(() => resolve(step()), 50))
    dareFrame.waitFor(later(() =>
      dareFrame.waitFor(later(() => document.body.append('Drawn')))))
  `)
  assert.equal(error, null)
})

test('every kind of error is reported with its message', async () => {
  const cases = [
    ['bars({', 'Unexpected end of input'],
    ['throw new Error("No data")', 'No data'],
    ['throw new RangeError()', 'RangeError'],
    ['throw { message: "No data" }', 'No data'],
    ['throw "No data"', 'No data'],
    ['throw null', 'Uncaught null'],
    ['Promise.reject(new Error("No answer"))', 'No answer'],
    ['Promise.reject()', 'Unknown error'],
    ['dareFrame.waitFor(Promise.reject(new Error("No room")))', 'No room'],
    ['dareFrame.fail(new Error("No map"))', 'No map'],
    ['bars("#map", { rows: [] })', 'There is no element "#map" to draw in.'],
    [
      'bars({ title: "Parks" })',
      "Cannot read properties of undefined (reading 'map')",
    ],
  ]
  for (const [source, message] of cases) {
    assert.equal(await reportOf(source), message)
  }
})

test('the notice about a ResizeObserver loop is not an error', async () => {
  const { frame, error } = await openFrame({
    source: `
      document.body.append('Drawn')
      window.notices = []
      window.addEventListener('error', ({ message }) => notices.push(message))
      new ResizeObserver(() => {
        if (notices.length) return
        document.body.style.height = document.body.offsetHeight + 1 + 'px'
      }).observe(document.body)
      dareFrame.waitFor(new Promise((resolve) => setTimeout(resolve, 100)))`,
  })
  assert.match((await frame.evaluate(() => notices))[0], /ResizeObserver loop/)
  assert.equal(error, null)
})

test('a frame that shows nothing is reported', async () => {
  const nothing = 'Nothing was drawn.'
  assert.equal(await reportOf('const parks = []'), nothing)
  assert.equal(
    await reportOf('<style>p{}</style>\n<script>1</script>\n', 'page'),
    nothing
  )
  assert.equal(await reportOf('<h1>Parks</h1>', 'page'), null)
})

test('text that looks like HTML does not break a script', async () => {
  const { frame } = await openFrame({
    source: `bars({ title: '<!-- <script></script>', rows: [] })`,
  })
  assert.equal(await frame.textContent('h3'), '<!-- <script></script>')
})

test('the font comes with the frame', async () => {
  const { frame } = await openFrame({ source: PARKS })
  const fonts = await frame.evaluate(async () =>
    [...(await document.fonts.ready)].map(({ family, status }) => [
      family.replaceAll('"', ''),
      status,
    ])
  )
  assert.deepEqual(fonts, [['Open Sans', 'loaded']])
})

test('the height message follows the content', async () => {
  const { page, frame } = await openFrame({ source: PARKS })
  const heightWithPadding = (padding) =>
    frame.evaluate((paddingBottom) => {
      document.body.style.paddingBottom = paddingBottom
      return document.body.getBoundingClientRect().height
    }, padding)

  await waitForMessages(page, 'dare:size', 1)
  const grown = await heightWithPadding('99.7px')
  await waitForMessages(page, 'dare:size', 2)
  const drawn = await heightWithPadding('')
  await waitForMessages(page, 'dare:size', 3)

  const sizes = await messagesOf(page, 'dare:size')
  assert.deepEqual(
    sizes.map(({ height }) => height),
    [drawn, grown, drawn].map(Math.ceil)
  )
})

test('a page fills its panel and scrolls to its end', async () => {
  const styles = {
    '.wrap { min-height: 100vh }': 700,
    '.wrap { min-height: 100vh } .tall { height: 900px }': 900,
    'html, body { height: 100% } .tall { height: 900px }': 900,
    'body { margin: 40px auto } .tall { height: 900px }': 900,
  }
  for (const [style, height] of Object.entries(styles)) {
    const { page, frame } = await openFrame({
      kind: 'page',
      source: `<style>${style}</style>
        <div class="wrap"><div class="tall"></div></div><p id="end">End</p>`,
    })
    const wrapper = await frame.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight)
      return document.querySelector('.wrap').offsetHeight
    })
    await page.waitForTimeout(150)
    const [end] = await frame.evaluate(boxesOf, '#end')
    assert.equal(wrapper, height, style)
    assert.ok(end.top > 0 && end.bottom <= 700, `${style}: ${end.bottom}`)
    assert.deepEqual(await messagesOf(page, 'dare:size'), [], style)
  }
})

test('only a drawing gets the look of title and note', async () => {
  const { frame } = await openFrame({
    kind: 'page',
    source: `<style>p { font-size: 18px }</style>
      <h2>Parks</h2><h3>Zion</h3><p>Own text</p>
      <script>bars({ note: 'In millions', rows: [['Zion', 4.95]] })</script>
      <script>bars({ title: 'Visits', rows: [['Zion', 4.95]] })</script>`,
  })
  const sizeOf = (selector) =>
    frame.evaluate(
      (wanted) =>
        parseFloat(getComputedStyle(document.querySelector(wanted)).fontSize),
      selector
    )
  assert.equal(await sizeOf('h3 + p'), 18)
  assert.equal(await sizeOf('section > p'), 13)
  assert.ok((await sizeOf('body > h3')) < (await sizeOf('h2')))
  assert.ok((await sizeOf('section > h3')) <= (await sizeOf('h2')))
})

test('a theme change repaints without reloading', async () => {
  const { page, frame } = await openFrame({
    source: `${PARKS}
      window.redraws = []
      dareFrame.onTheme(() =>
        redraws.push([document.documentElement.dataset.mode, dareFrame.token('chart-1')]))`,
  })
  const look = () =>
    frame.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      strongBar: getComputedStyle(document.querySelector('.strong i'))
        .backgroundImage,
      redraws: window.redraws,
    }))
  const theme = { type: 'dare:theme', tokens: DARK, dark: true }

  const light = await look()
  assert.equal(light.background, 'rgb(255, 255, 255)')
  assert.match(light.strongBar, /rgb\(238, 24, 60\), rgb\(2, 53, 114\)/)

  await frame.evaluate((request) => {
    window.postMessage(request, '*')
    return new Promise((resolve) => setTimeout(resolve, 50))
  }, theme)
  assert.deepEqual(await look(), light, 'only the parent may change the theme')

  await ask(page, theme)
  await frame.waitForFunction(() => window.redraws.length > 0)
  const dark = await look()
  assert.equal(dark.background, 'rgb(1, 10, 20)')
  assert.match(dark.strongBar, /\((.+) 0px, \1 0px\)/)
  assert.deepEqual(dark.redraws, [['dark', DARK['chart-1']]])
})

test('drawing on a target replaces what was there', async () => {
  const { frame } = await openFrame({
    kind: 'page',
    source: `<div id="parks">Loading</div><script>
      const parks = document.getElementById('parks')
      bars('#parks', { title: 'First', rows: [['Zion', 1], ['Acadia', 2]] })
      bars(parks, { title: 'Second', rows: [['Yosemite', 3]] })
    </script>`,
  })
  assert.equal(await frame.innerText('#parks'), 'Yosemite\n3')
  assert.equal(await frame.locator('section').count(), 0)
})

const DRAWINGS = [
  `bars(side, { rows: [['Zion', 4.95]] })`,
  `lines(side, { x: [2019, 2024], series: [['Zion', [4.49, 4.95]]] })`,
  `flow(side, { nodes: [{ id: 'zion', title: 'Zion' }] })`,
]
const SIDE = '<div id="side"></div>'
const TEXT = `The parks of the United States had more visitors last year than
  ever, and Zion was the busiest of them all in the summer months.`
const beside = (style, side = SIDE, textStyle = '') =>
  `<div style="gap: 24px; ${style}">${side}
    <div id="text" style="${textStyle}">${TEXT}</div></div>`
const CARD = `<div style="padding: 16px; border: 1px solid">${SIDE}</div>`

/** With the least width of a drawing, and of a text beside it. */
const PLACES = [
  [SIDE, 712],
  [`<div style="display: grid; place-items: center">${SIDE}</div>`, 712],
  [beside('display: flex; flex-direction: column; align-items: center'), 712],
  ['<dialog open id="side"></dialog>', 640],
  [`<details><summary>More</summary>${SIDE}</details>`, 712],
  [
    `<style>#row { display: grid } .closed { grid-template-columns: 1fr 0fr }
      .closed #side { min-width: 0; overflow: hidden }</style>
      <div id="row" class="closed"><p>Zion</p>${SIDE}</div>`,
    712,
  ],
  [beside('display: grid; grid-template-columns: 1fr 1fr'), 344, 344],
  [beside('display: flex', SIDE, 'flex: 1'), 240, 380],
  [
    beside('display: flex', '<div id="side" style="flex-shrink: 0"></div>'),
    240,
    380,
  ],
  [beside('display: grid; grid-template-columns: auto 1fr'), 240, 380],
  [beside('display: grid; grid-template-columns: max-content 1fr'), 240, 380],
  [beside('display: flex'), 140, 500],
  // The text takes all but the least that a drawing or a bar needs.
  [beside('display: grid; grid-template-columns: 1fr auto'), 90, 500],
  [
    `<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px">
      ${CARD.repeat(4)}</div>`,
    130,
  ],
]

test('a drawing fills any place and leaves room for what is beside it', async () => {
  for (const drawing of DRAWINGS) {
    await atOnce(PLACES, async ([place, least, leastText = 0]) => {
      const { page, frame, error } = await openFrame({
        kind: 'page',
        source: `<h1>Parks</h1>${place}<script>
          for (const side of document.querySelectorAll('#side')) ${drawing}
        </script>`,
      })
      const state = `${drawing} in ${place}`
      assert.equal(error, null, state)
      // Two of the places open only after the report.
      await frame.evaluate(() => {
        document.querySelector('details')?.setAttribute('open', '')
        document.querySelector('.closed')?.classList.remove('closed')
      })
      await frame.waitForSelector('#side :is(svg, .bar)')
      const [{ width }] = await frame.evaluate(boxesOf, '#side')
      const [text] = await frame.evaluate(boxesOf, '#text')
      assert.ok(width >= least, `${state}: ${width}px`)
      if (text) assert.ok(text.width >= leastText, `${state}: ${text.width}px`)
      const pageWidth = await frame.evaluate(
        'document.documentElement.scrollWidth'
      )
      assert.equal(pageWidth, 760, state)
      await page.close()
    })
  }
})

test('bars share one track, beside the labels or below them', async () => {
  const source = `bars({ unit: 'requests per second at the front door', rows: [
    ['No waiting room', 5000, 'strong'],
    ['Waiting room, at the chosen rate', -100],
  ] })`
  for (const [width, isBeside] of [
    [760, true],
    [380, false],
  ]) {
    const { frame } = await openFrame({ source, width })
    const [label] = await frame.evaluate(boxesOf, '.label')
    const [track, otherTrack] = await frame.evaluate(boxesOf, '.track')
    const [positive, negative] = await frame.evaluate(boxesOf, '.track i')
    const [body] = await frame.evaluate(boxesOf, 'body')

    assert.equal(otherTrack.left, track.left)
    assert.equal(otherTrack.width, track.width)
    assert.ok(track.width > width / 3 && track.right < body.right)
    assert.ok(Math.abs(negative.right - positive.left) < 1, 'one zero line')
    assert.equal(label.right <= track.left, isBeside)
    assert.equal(label.bottom <= track.top, !isBeside)
  }
})

test('words and value stand above a slider as wide as its place', async () => {
  const labels = [
    'Home price: <b>$275,000</b><br><input type="range" style="width: 100%">',
    'People at 8:00 <input type="range"> <b>50,000</b>',
  ]
  const source = labels.map((label) => `<div><label>${label}</label></div>`)
  for (const width of [640, 380]) {
    const { frame } = await openFrame({
      kind: 'page',
      source: `<div class="cols">${source.join('')}</div>`,
      width,
    })
    const [places, values, sliders] = await Promise.all(
      ['.cols > div', 'b', 'input'].map((part) => frame.evaluate(boxesOf, part))
    )
    sliders.forEach((slider, index) => {
      assert.equal(slider.width, places[index].width)
      assert.ok(values[index].bottom <= slider.top)
      assert.ok(values[index].top - places[index].top < 5, 'on the first line')
    })
  }
})

test('a label is a sentence unless it is a control with its name', async () => {
  const { page, frame } = await openFrame({
    kind: 'page',
    source: `<label>Alerts for <b>cardiac arrest</b> before the call ends</label>
      <label><input type="radio"> The <b>House</b> votes first</label>
      <label>Order <select><option>2024</option></select></label>
      <input type="number" min="0" max="9" step="1" placeholder="e.g. 30">`,
  })
  const labels = await frame.evaluate(() =>
    [...document.querySelectorAll('label')].map(
      (label) => getComputedStyle(label).display
    )
  )
  assert.deepEqual(labels, ['inline', 'inline', 'inline-flex'])
  const [field] = await frame.evaluate(boxesOf, '[type=number]')
  assert.equal(field.width, 120)
  await page.close()
})

test('a wide table scrolls in its own place, a small one fills it', async () => {
  const tableOf = (length) => {
    const cells = Array.from({ length }, (_, year) => `<td>$${year}1,000</td>`)
    return `<table><tr><th>College</th>${cells.join('')}</tr></table>`
  }
  const { frame } = await openFrame({
    kind: 'page',
    source: `<h1>Tuition</h1>${tableOf(2)}${tableOf(12)}`,
    width: 380,
  })
  const [small, wide] = await frame.evaluate(() =>
    [...document.querySelectorAll('table')].map((table) => ({
      place: table.clientWidth,
      content: table.scrollWidth,
      row: table.querySelector('tr').getBoundingClientRect().width,
    }))
  )
  assert.deepEqual(small, { place: 332, content: 332, row: 332 })
  assert.ok(wide.place === 332 && wide.content > 600, JSON.stringify(wide))
  assert.equal(
    await frame.evaluate(() => document.documentElement.scrollWidth),
    380
  )
})

test('a link leads to its section, and never out of the page', async () => {
  const { frame } = await openFrame({
    kind: 'page',
    source: `<a href="#costs">Costs</a> <a href="https://www.nps.gov"><b>Parks</b></a>
      <p style="height: 3000px"></p><h2 id="costs">What it costs</h2>`,
  })
  await frame.click('text=Parks')
  await frame.click('text=Costs')
  await frame.waitForFunction(
    () => costs.getBoundingClientRect().top < innerHeight
  )
})
