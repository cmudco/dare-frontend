import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ask, DARK, openFrame, readSource } from './harness.mjs'

const CITIES = `{
  title: 'Columbus grew',
  unit: '%',
  x: [1950, 1960, 2020],
  series: [
    ['Columbus', [0, 25.3, 141], 'strong'],
    ['Pittsburgh', [0, -10.8, -55.2]],
    ['Cleveland', [0, -4.3, -59.2]],
  ],
}`

test('a click selects a park once, however often the page has drawn', async () => {
  const source = await readSource('page', 'table-and-clicks')
  // Without the page's own off(), only a new drawing can drop old handlers.
  const counting = `<script>{
    const { chart } = window
    window.runs = 0
    window.chart = (...given) => {
      const made = chart(...given)
      const count = (handler) => (event) => { runs++; handler(event) }
      return { off: () => {}, on: (type, run) => made.on(type, count(run)) }
    }
  }</script>`
  const { page, frame } = await openFrame({
    kind: 'page',
    source: counting + source,
  })
  for (const view of ['Change (M)', 'Change (%)', '2019 vs 2024']) {
    await frame.locator('.seg button', { hasText: view }).click()
  }
  await page.setViewportSize({ width: 600, height: 800 })
  await page.waitForTimeout(100)

  const name = frame.locator('svg text', { hasText: 'Zion' })
  const { x, y, width } = await name.boundingBox()
  await page.mouse.click(x + width + 30, y)
  assert.equal(await frame.evaluate('runs'), 1)
  const selected = frame.locator('tr[aria-selected="true"]')
  assert.match(await selected.innerText(), /^Zion/)
  await page.close()
})

const CITIES_PAGE = {
  kind: 'page',
  source: `<h1>Cities</h1><div id="cities"></div>
    <script>lines('#cities', ${CITIES})</script>`,
}

/** Runs in the browser and tells drawings apart that look different. */
const looksOfDrawing = () =>
  [...document.querySelectorAll('svg, svg text, svg path')].map((shape) => [
    shape.tagName === 'text' && shape.textContent,
    ...['fill', 'stroke', 'transform', 'd', 'width'].map((name) =>
      shape.getAttribute(name)
    ),
    getComputedStyle(shape).fontSize,
  ])

const turnDark = async ({ page, frame }) => {
  await ask(page, { type: 'dare:theme', tokens: DARK, dark: true })
  await frame.waitForSelector(':root[data-mode="dark"]')
}

test('a theme change repaints everything, also what was hidden then', async () => {
  const fresh = await openFrame({ ...CITIES_PAGE, dark: true })
  const wanted = await fresh.frame.evaluate(looksOfDrawing)
  assert.ok(wanted.length > 20)
  await fresh.page.close()

  const hiding = { hidden: '#cities { display: none }', shown: '' }
  for (const [atStart, atChange] of [
    ['shown', 'shown'],
    ['shown', 'hidden'],
    ['hidden', 'hidden'],
  ]) {
    const { kind, source } = CITIES_PAGE
    const styled = `<style>${hiding[atStart]}</style>${source}`
    const opened = await openFrame({ kind, source: styled })
    const { page, frame, error } = opened
    const restyle = (css) =>
      frame.evaluate((text) => {
        document.querySelector('body style').textContent = text
        return new Promise((resolve) => setTimeout(resolve, 50))
      }, css)
    assert.equal(error, null)
    await restyle(hiding[atChange])
    await turnDark(opened)
    await restyle(hiding.shown)
    const state = `${atStart}, ${atChange} during the change`
    assert.deepEqual(await frame.evaluate(looksOfDrawing), wanted, state)
    await page.close()
  }
})

const STATES = `chart({ option: {
  xAxis: { type: 'category', data: ['California', 'Texas', 'Florida',
    'New York', 'Pennsylvania', 'Illinois', 'Ohio', 'Georgia', 'Michigan'] },
  yAxis: {},
  series: [{ type: 'bar', data: [39, 31, 23, 20, 13, 13, 12, 11, 10] }],
} })`

test('a series that is switched off stays off until new data comes', async () => {
  const { page, frame } = await openFrame({
    kind: 'page',
    source: `<div id="parks"></div><script>
      const draw = (visits) => chart('#parks', { option: {
        legend: {}, xAxis: { data: ['2019', '2024'] }, yAxis: {}, series: [
          { name: 'Zion', type: 'bar', data: visits },
          { name: 'Acadia', type: 'bar', data: [3, 4] },
        ] } })
      draw([4, 5])
    </script>`,
  })
  const bars = () =>
    frame.evaluate(
      () => document.querySelectorAll('svg path[fill^="rgb"]').length
    )
  const all = await bars()
  await frame.locator('svg text', { hasText: 'Acadia' }).click()
  await page.waitForTimeout(50)
  const fewer = await bars()
  assert.ok(fewer < all)

  await turnDark({ page, frame })
  assert.equal(await bars(), fewer, 'after a new theme')
  await page.setViewportSize({ width: 600, height: 700 })
  await page.waitForTimeout(100)
  assert.equal(await bars(), fewer, 'at a new width')
  await frame.evaluate(() => draw([5, 6]))
  assert.equal(await bars(), all, 'with new data')
  await page.close()
})

test('a resized drawing looks like a fresh one', async () => {
  for (const source of [STATES, `lines(${CITIES})`]) {
    for (const [from, to] of [
      [380, 1300],
      [1300, 380],
    ]) {
      const fresh = await openFrame({ source, width: to })
      const wanted = await fresh.frame.evaluate(looksOfDrawing)
      await fresh.page.close()
      const { page, frame } = await openFrame({ source, width: from })
      await page.setViewportSize({ width: to, height: 800 })
      await page.waitForTimeout(100)
      assert.deepEqual(await frame.evaluate(looksOfDrawing), wanted)
      await page.close()
    }
  }
})

/** Runs in the browser: where lines end, how they look, and what is written. */
const linesAndTexts = () => {
  const endOf = (path) =>
    path
      .getPointAtLength(path.getTotalLength())
      .matrixTransform(path.getScreenCTM())
  return {
    lines: [...document.querySelectorAll('svg path[fill="none"]')]
      // The scale has thinner ones.
      .filter((path) => path.getAttribute('stroke-width') >= 2)
      .map((path) => ({
        y: endOf(path).y,
        look: ['stroke', 'stroke-dasharray', 'stroke-width']
          .map((name) => path.getAttribute(name))
          .join(),
      })),
    texts: [...document.querySelectorAll('svg text')].map((text) => {
      const { x, y, height } = text.getBoundingClientRect()
      return { text: text.textContent, x, y: y + height / 2 }
    }),
  }
}

const SHARES = [
  ['Coal', [50, 16], 'strong'],
  ['Natural gas', [19, 43]],
  ['Nuclear', [19, 18]],
  ['Wind', [0.4, 10]],
  ['Solar', [0.1, 7]],
  ['Hydro', [6, 6]],
  ['Oil', [3, 1]],
  ['Other', [2.5, 1]],
]
const LONG_NAME = 'Natural gas and other fossil gases from the ground'
/** Just so far apart that their names would fit if no words stood below. */
const CLOSE = [68, 61, 54, 47, 40].map((end, place) => [
  ['Zion', 'Acadia', 'Olympic', 'Glacier', 'Arches'][place],
  [100, end],
])
const TERMS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'].map(
  (count) => `${count} congressional session`
)

test('each name stands at the end of its line, or all stand above', async () => {
  for (const [series, width, isBeside, x = [2005, 2024]] of [
    [SHARES.slice(0, 4), 640, true],
    [SHARES.slice(0, 4), 440, false],
    [SHARES.slice(0, 6), 1050, false],
    [SHARES, 340, false],
    [SHARES.slice(6), 1050, false],
    [[SHARES[0], [LONG_NAME, [19, 43]]], 640, false],
    [CLOSE, 640, true],
    [CLOSE, 640, true, TERMS],
  ]) {
    const lastOf = ([, values]) => values[1]
    const lines = series.map(([name, [first, last], tone]) => {
      const values = x.map((_, place) => (place ? last : first))
      return [name, values, tone]
    })
    const { page, frame } = await openFrame({
      source: `lines(${JSON.stringify({ unit: '%', x, series: lines })})`,
      width,
    })
    const drawn = await frame.evaluate(linesAndTexts)
    const state = `${series.length} lines at ${width}px over ${x[0]}`
    const names = [...series]
      .sort((one, other) => lastOf(other) - lastOf(one))
      .map(([name]) =>
        drawn.texts.find(({ text }) => text.startsWith(`${name}  `))
      )
    assert.ok(names.every(Boolean), `whole names of ${state}`)

    const ends = drawn.lines.map(({ y }) => y).sort((one, two) => one - two)
    if (isBeside) {
      names.forEach(({ text, y }, index) => {
        assert.ok(Math.abs(y - ends[index]) < 7, `${text} of ${state}`)
      })
    } else {
      const inOrder = [...names].sort(
        (one, other) => one.y - other.y || one.x - other.x
      )
      assert.deepEqual(names, inOrder, state)
      assert.ok(names.at(-1).y < ends[0], state)
      const looks = new Set(drawn.lines.map(({ look }) => look))
      assert.equal(looks.size, series.length, state)
    }
    await page.close()
  }
})

test('the first and the last year are always there', async () => {
  for (const [x, wanted] of [
    [[2005, 2024], /^2005,2024$/],
    [[1990, 2000, 2010, 2020, 2022, 2023, 2024], /^1990,2000,2010,2024$/],
    [[1950, 1951, 1953, 1990, 2024], /^1950,1990,2024$/],
  ]) {
    const source = `lines(${JSON.stringify({ x, series: [['Rent', x]] })})`
    const { page, frame } = await openFrame({ source, width: 380 })
    const { texts } = await frame.evaluate(linesAndTexts)
    const years = texts
      .map(({ text }) => text)
      .filter((text) => x.includes(+text))
    assert.match(years.join(), wanted)
    await page.close()
  }
})

test('drawings shrink with their columns', async () => {
  const layouts = [
    ['display: grid; grid-template-columns: 1fr 1fr', ''],
    ['display: flex', 'flex: 1'],
  ]
  for (const [parent, child] of layouts) {
    const { page, frame } = await openFrame({
      kind: 'page',
      width: 1000,
      source: `<div style="${parent}">
        <div id="left" style="${child}"></div>
        <div id="right" style="${child}"></div>
      </div>
      <script>for (const id of ['#left', '#right']) lines(id, ${CITIES})</script>`,
    })
    const widths = () =>
      frame.evaluate(() =>
        [...document.querySelectorAll('svg')].map((svg) => svg.clientWidth)
      )
    assert.deepEqual(await widths(), [476, 476], parent)
    await page.setViewportSize({ width: 600, height: 800 })
    await page.waitForTimeout(100)
    assert.deepEqual(await widths(), [276, 276], parent)
    await page.close()
  }
})

test('a drawing that leaves the page is released', async () => {
  const { page, frame } = await openFrame(CITIES_PAGE)
  // ECharts marks the element of a living instance with its id.
  const canvas = await frame.evaluateHandle(() =>
    document.querySelector('[_echarts_instance_]')
  )
  const idOf = (element) => element.getAttribute('_echarts_instance_')
  assert.match(await canvas.evaluate(idOf), /^ec_/)
  await frame.evaluate(() => (cities.innerHTML = ''))
  await page.waitForTimeout(50)
  assert.equal(await canvas.evaluate(idOf), '')

  await frame.evaluate(`lines('#cities', ${CITIES})`)
  assert.equal(await frame.locator('#cities svg').count(), 1)
  await page.close()
})

test('what cannot be drawn is reported in sentences', async () => {
  const bar = `series: [{ type: 'bar', data: [1] }]`
  const cases = [
    [
      `chart({ title: 'Parks', ${bar} })`,
      'chart() needs option: chart({ option: { series: [...] } }).',
    ],
    [
      `chart({ option: { xAxis: {}, yAxis: {} } })`,
      'The option has no series, so nothing can be drawn.',
    ],
    [
      `chart({ option: { series: [{ type: 'gauge', data: [1] }] } })`,
      'There is no "gauge" chart here.',
    ],
    [
      `chart({ option: { series: [{ type: 'bar', coordinateSystem: 'polar' }] } })`,
      'There is no "polar" coordinate system here.',
    ],
    [
      `chart({ option: { series: [{ type: 'heatmap', data: [[0, 0, 1]] }] } })`,
      'A heatmap needs a visualMap: { min, max, inRange: { color: [...] } }.',
    ],
    [
      `chart({ option: { series: [{ type: 'radar', data: [] }] } })`,
      'A radar chart needs radar: { indicator: [{ name, max }] }.',
    ],
    [
      `chart({ option: { series: [{ type: 'bar', data: [1],
        label: { show: true, formatter() { throw new Error('No unit') } } }] } })`,
      'No unit',
    ],
    [`chart('#map', {})`, 'There is no element "#map" to draw in.'],
    ...[
      `lines({ title: 'Cities', x: [1950] })`,
      `lines({ x: [1950], series: [] })`,
      `lines({ x: [1950], series: [{ name: 'Columbus', values: [1] }] })`,
    ].map((source) => [
      source,
      'lines() needs x: [...] and series: [[name, values], ...].',
    ]),
    [
      `lines({ x: [1950, 1960], series: [['Columbus', [1, 2, 3]]] })`,
      '"Columbus" has 3 values for 2 places in x.',
    ],
    [
      `lines({ x: [1950, 1960], series: [['Columbus', [null, NaN]]] })`,
      '"Columbus" has no number to draw.',
    ],
  ]
  for (const [source, message] of cases) {
    const { page, error } = await openFrame({ source })
    assert.equal(error, message)
    await page.close()
  }
})

test('drawing again on a target replaces the drawing', async () => {
  const { page, frame } = await openFrame({
    kind: 'page',
    source: `<div id="parks" style="height: 900px">Loading</div><script>
      const option = (value) => ({
        xAxis: { type: 'category', data: ['Zion'] },
        yAxis: {},
        series: [{ type: 'bar', data: [value], label: { show: true } }],
      })
      const parks = document.getElementById('parks')
      const made = chart('#parks', { option: option(4.95) })
      chart(parks, { height: 200, option: option(3.21) })
    </script>`,
  })
  const drawn = () =>
    frame.evaluate(() => ({
      height: parks.offsetHeight,
      drawings: parks.querySelectorAll('svg').length,
      text: parks.innerText.match(/Loading|\d\.\d\d/g),
    }))
  assert.deepEqual(await frame.evaluate('Object.keys(made)'), ['on', 'off'])
  assert.deepEqual(await drawn(), { height: 200, drawings: 1, text: ['3.21'] })

  await frame.evaluate(() => {
    bars(parks, { rows: [['Acadia', 1]] })
    chart(parks, { height: 240, option: option(7.65) })
  })
  assert.deepEqual(await drawn(), { height: 240, drawings: 1, text: ['7.65'] })
  await page.close()
})

test('a chart in a frame that opens later is drawn then', async () => {
  for (const css of ['display: none', 'width: 0', 'width: 20px']) {
    const { page, frame, error } = await openFrame({
      source: `lines(${CITIES})`,
      frameStyle: css,
    })
    assert.equal(error, null, css)
    await page.evaluate(() => {
      frame.style.display = 'block'
      frame.style.width = '100%'
    })
    await page.waitForTimeout(100)
    assert.ok((await frame.locator('svg text').count()) > 5, css)
    await page.close()
  }
})
