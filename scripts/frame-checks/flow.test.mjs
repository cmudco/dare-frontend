import assert from 'node:assert/strict'
import { test } from 'node:test'
import { flowFlaws, recorded } from './flaws.mjs'
import { atOnce, openFrame, readSource } from './harness.mjs'

const PERMIT = {
  groups: [
    { id: 'visitor', title: 'Visitor' },
    { id: 'booking', title: 'Booking' },
    { id: 'office', title: 'Park office' },
  ],
  nodes: [
    { id: 'browser', title: 'Browser', note: 'at 8 am', group: 'visitor' },
    {
      id: 'queue',
      title: 'Waiting room',
      note: 'admits steadily',
      group: 'booking',
      detail: 'Holds people in line.',
    },
    {
      id: 'hold',
      title: 'Timed hold',
      note: 'keeps one campsite',
      group: 'booking',
      detail: 'Keeps a campsite for 10 minutes.',
    },
    { id: 'pay', title: 'Payment', note: 'by card', group: 'booking' },
    { id: 'permit', title: 'Permit', note: 'sent by email', group: 'office' },
  ],
  links: [
    ['browser', 'queue', 'joins'],
    ['queue', 'hold', 'admitted'],
    ['hold', 'pay'],
    ['hold', 'queue', 'expired', 'dashed'],
    ['pay', 'permit', 'paid'],
  ],
}

const boxesNamed = (...titles) => titles.map((title) => ({ id: title, title }))
const grouped = (titlesByGroup, links) => ({
  groups: boxesNamed(...Object.keys(titlesByGroup)),
  nodes: Object.entries(titlesByGroup).flatMap(([group, titles]) =>
    boxesNamed(...titles).map((box) => ({ ...box, group }))
  ),
  links,
})
const STEPS = Array.from({ length: 25 }, (_, index) => `Step ${index}`)
const ODD_FLOWS = {
  'a box without a link': grouped(
    { Student: ['Web app'], Services: ['API', 'Logging'], Data: ['Database'] },
    [
      ['Web app', 'API', 'calls'],
      ['API', 'Database', 'writes'],
    ]
  ),
  'a part without a link': grouped(
    {
      Student: ['Web app', 'Kiosk'],
      Services: ['API', 'Jobs'],
      Data: ['Mail'],
    },
    [
      ['Web app', 'API', 'calls'],
      ['Jobs', 'Mail', 'sends'],
    ]
  ),
  'a link to itself in the last band': grouped(
    { Front: ['Request'], Back: ['Worker'] },
    [
      ['Request', 'Worker'],
      ['Worker', 'Worker', 'retry', 'dashed'],
    ]
  ),
  'many links between two boxes': grouped(
    { Student: ['Portal'], Office: ['Registrar'] },
    [
      ['Portal', 'Registrar', 'asks'],
      ['Portal', 'Registrar', 'reminds', 'dashed'],
      ['Registrar', 'Portal', 'answers'],
    ]
  ),
  'a long group title': grouped(
    {
      'Everything that the office does between the deadline and the first day of the term':
        ['Review'],
    },
    []
  ),
  'a box that all others lead to': {
    nodes: boxesNamed(...STEPS.slice(0, 7)),
    links: STEPS.slice(1, 7).map((step) => [step, STEPS[0]]),
  },
  'three ways that join again, and a way back': {
    nodes: boxesNamed('Draft', 'Review', 'Build', 'Test', 'Deploy'),
    links: [
      ['Draft', 'Review'],
      ['Draft', 'Build'],
      ['Draft', 'Test'],
      ['Review', 'Deploy'],
      ['Build', 'Deploy'],
      ['Test', 'Deploy'],
      ['Deploy', 'Draft', undefined, 'dashed'],
    ],
  },
  'a circle': {
    nodes: boxesNamed('Draft', 'Review', 'Publish'),
    links: [
      ['Draft', 'Review'],
      ['Review', 'Publish', 'approved'],
      ['Publish', 'Draft', 'next issue'],
    ],
  },
  '25 boxes': {
    nodes: boxesNamed(...STEPS),
    links: STEPS.flatMap((step, index) =>
      [1, 2]
        .filter((ahead) => STEPS[index + ahead])
        .map((ahead) => [step, STEPS[index + ahead]])
    ),
  },
}

test('a flow of any shape is drawn true and without flaws', async () => {
  const flows = Object.entries({ permit: PERMIT, ...ODD_FLOWS })
  for (const width of [900, 760, 380]) {
    await atOnce(flows, async ([name, flow]) => {
      const source = recorded('visual', `flow(${JSON.stringify(flow)})`)
      const { page, frame, error } = await openFrame({ source, width })
      const state = `${name}, ${width}px`
      assert.equal(error, null, state)
      assert.deepEqual(await frame.evaluate(flowFlaws), [], state)
      await page.close()
    })
  }
})

test('boxes of a chain stand on one line, whatever leads back', async () => {
  const chain = {
    nodes: boxesNamed('Open request', 'Checks', 'Review', 'Deploy'),
    links: [
      ['Open request', 'Checks'],
      ['Checks', 'Review', 'pass'],
      ['Review', 'Deploy', 'approved'],
      ['Checks', 'Open request', 'fail', 'dashed'],
      ['Review', 'Checks', 'again', 'dashed'],
      ['Review', 'Open request', 'changes', 'dashed'],
    ],
  }
  const source = `flow(${JSON.stringify(chain)})`
  for (const [width, side] of [
    [900, 'top'],
    [380, 'left'],
  ]) {
    const { page, frame } = await openFrame({ source, width })
    const places = await frame.$$eval(
      '.box',
      (boxes, edge) => boxes.map(({ style }) => style[edge]),
      side
    )
    assert.equal(new Set(places).size, 1, `${width}px: ${places}`)
    await page.close()
  }
})

const PERMIT_PAGE = {
  kind: 'page',
  source: `<div id="permit">Loading</div><script>
    const permit = ${JSON.stringify(PERMIT)}
    flow('#permit', permit)
  </script>`,
}
const boxNamed = (title) => `.box:has(b:text-is("${title}"))`

/** Runs in the browser and tells what a chosen box changes. */
const readChoice = () => {
  const textsOf = (selector) =>
    [...document.querySelectorAll(selector)].map((part) => part.textContent)
  return {
    detail: textsOf('.flow .detail')[0],
    pressed: textsOf('.box[aria-pressed="true"] b'),
    clearLabels: textsOf('.flow .label:not(.dim, :empty)'),
    dimArrows: document.querySelectorAll('.flow .arrow.dim').length,
  }
}
const NOTHING_CHOSEN = {
  detail: 'Select a box to read more.',
  pressed: [],
  clearLabels: ['joins', 'admitted', 'expired', 'paid'],
  dimArrows: 0,
}
const HOLD_CHOSEN = {
  detail: 'Timed hold Keeps a campsite for 10 minutes.',
  pressed: ['Timed hold'],
  clearLabels: ['admitted', 'expired'],
  dimArrows: 2,
}

test('a box with a detail shows it, with the mouse and the keyboard', async () => {
  const { page, frame } = await openFrame(PERMIT_PAGE)
  assert.deepEqual(await frame.evaluate(readChoice), NOTHING_CHOSEN)

  await frame.click(boxNamed('Timed hold'))
  assert.deepEqual(await frame.evaluate(readChoice), HOLD_CHOSEN)
  await frame.click(boxNamed('Timed hold'))
  assert.deepEqual(await frame.evaluate(readChoice), NOTHING_CHOSEN)

  await frame.focus(boxNamed('Waiting room'))
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  assert.deepEqual(await frame.evaluate(readChoice), HOLD_CHOSEN)
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Space')
  const { pressed } = await frame.evaluate(readChoice)
  assert.deepEqual(pressed, ['Waiting room'])
  assert.equal(await frame.locator('div.box').count(), 3)
})

test('a reader without sight hears where each box leads', async () => {
  const { frame } = await openFrame(PERMIT_PAGE)
  const heard = await frame.locator('#permit').ariaSnapshot()
  assert.match(
    heard,
    /button "Timed hold keeps one campsite\. In Booking\. Leads to Payment; Waiting room: expired\."/
  )
  assert.match(heard, /Permit sent by email\. In Park office\./)
  assert.equal(heard.match(/admitted/g).length, 1, 'labels are not repeated')
})

test('a new drawing replaces the old one without a gap or a jump', async () => {
  const { frame } = await openFrame(PERMIT_PAGE)
  assert.ok(!(await frame.innerText('#permit')).includes('Loading'))
  await frame.click(boxNamed('Timed hold'))
  const seen = await frame.evaluate(async () => {
    const place = document.getElementById('permit')
    const redraw = (tone) =>
      flow(place, {
        ...permit,
        nodes: permit.nodes.map((node) => ({ ...node, tone })),
      })
    const states = new Set()
    redraw('strong')
    redraw('quiet')
    redraw('strong')
    for (let frames = 0; frames < 30; frames++) {
      const drawings = place.querySelectorAll('.flow:not(.pending)').length
      states.add(`${drawings} drawing, ${place.offsetHeight}px`)
      await new Promise(requestAnimationFrame)
    }
    return {
      states: states.size,
      drawings: document.querySelectorAll('.flow').length,
      strongBoxes: document.querySelectorAll('.box.strong').length,
    }
  })
  assert.deepEqual(seen, { states: 1, drawings: 1, strongBoxes: 5 })
  assert.deepEqual(await frame.evaluate(readChoice), HOLD_CHOSEN)
})

const setFrame = (page, style) =>
  page.evaluate((wanted) => Object.assign(frame.style, wanted), style)
const drawnSize = (frame) =>
  frame.$eval('.stage', ({ style }) =>
    [style.width, style.height, style.transform].join(' ')
  )

test('a new width draws again, a new height does not', async () => {
  const { page, frame } = await openFrame(PERMIT_PAGE)
  await frame.evaluate(() => {
    window.changes = 0
    new MutationObserver(() => window.changes++).observe(
      document.querySelector('.stage'),
      { attributes: true }
    )
  })
  const changesAfter = async (style) => {
    await setFrame(page, style)
    await frame.waitForTimeout(300)
    return frame.evaluate(() => window.changes)
  }
  assert.equal(await changesAfter({ height: '500px' }), 0)
  assert.ok((await changesAfter({ width: '500px' })) > 0)
})

test('the last of two quick width changes wins', async () => {
  const kind = 'page'
  const source = await readSource(kind, 'architecture')
  const settled = await openFrame({ kind, source, width: 900 })
  const wanted = await drawnSize(settled.frame)
  await atOnce([20, 40, 80], async (pause) => {
    const { page, frame } = await openFrame({ kind, source, width: 700 })
    await setFrame(page, { width: '380px' })
    await page.waitForTimeout(pause)
    await setFrame(page, { width: '900px' })
    await page.waitForTimeout(1500)
    assert.equal(await drawnSize(frame), wanted, `after ${pause} ms`)
    await page.close()
  })
})

test('a target may come into the page after the call', async () => {
  const { frame, error } = await openFrame({
    kind: 'visual',
    source: `const place = document.createElement('div')
      flow(place, ${JSON.stringify(PERMIT)})
      document.body.append(place)`,
  })
  assert.equal(error, null)
  assert.equal(await frame.locator('.box:visible').count(), 5)
})

test('a place without a width of its own is widened or reported', async () => {
  const inBox = (style) =>
    `<div style="${style}"><div id="permit"></div><p>By the park</p></div>`
  const NO_WIDTH = 'The element to draw in has no width.'
  const cases = [
    [inBox('display: flex; flex-direction: column; align-items: center'), null],
    [inBox('display: flex'), null],
    [inBox('display: grid; place-items: center'), null],
    ['<div id="permit" style="display: inline-block"></div>', NO_WIDTH],
    ['<table><tr><td id="permit"></td></tr></table>', null],
    ['<dialog open id="permit"></dialog>', NO_WIDTH],
    ['<details><summary>More</summary><div id="permit"></div></details>', null],
  ]
  for (const [place, wanted] of cases) {
    const { page, frame, error } = await openFrame({
      kind: 'page',
      source: `<h1>Permits</h1>${place}
        <script>flow('#permit', ${JSON.stringify(PERMIT)})</script>`,
    })
    assert.equal(error, wanted, place)
    if (!wanted) {
      await frame.evaluate(() =>
        document.querySelector('details')?.setAttribute('open', '')
      )
      await frame.waitForSelector('.flow:not(.pending)', { timeout: 2000 })
      const { width } = await frame.locator('.flow').boundingBox()
      assert.ok(width > 600, `${place}: ${width}px`)
    }
    await page.close()
  }
})

test('a target hidden after the call is drawn once it shows', async () => {
  const hiddenAfter = (pause) => ({
    kind: 'page',
    width: 380,
    source: `<h1>Steps</h1><div id="steps"></div><script>
      flow('#steps', ${JSON.stringify(ODD_FLOWS['25 boxes'])})
      const { style } = document.getElementById('steps')
      setTimeout(() => (style.display = 'none'), ${pause})
      setTimeout(() => (style.display = ''), 300)
    </script>`,
  })
  const sizes = []
  await atOnce([1000, 0, 1, 10, 30], async (pause) => {
    const { page, frame } = await openFrame(hiddenAfter(pause))
    await frame.waitForTimeout(800)
    sizes.push(await drawnSize(frame))
    await page.close()
  })
  assert.equal(new Set(sizes).size, 1, sizes.join('\n'))
})

test('an unknown id is reported by name', async () => {
  const links = [['pay', 'permits']]
  const { error } = await openFrame({
    kind: 'visual',
    source: `flow(${JSON.stringify({ ...PERMIT, links })})`,
  })
  assert.equal(
    error,
    'There is no box "permits" for the link from "pay" to "permits".'
  )
})
