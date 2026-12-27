import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ask,
  DARK,
  messagesOf,
  openFrame,
  showWhole,
  waitForMessages,
} from './harness.mjs'

const takePicture = async (page) => {
  await ask(page, { type: 'dare:take-picture' })
  await waitForMessages(page, 'dare:picture')
  const [{ bytes }] = await messagesOf(page, 'dare:picture')
  return bytes
}

/** The size of a picture, and the share of it that looks different. */
const compare = (page, picture, screenshot) =>
  page.evaluate(
    async (files) => {
      const [one, other] = await Promise.all(
        files.map(async (file) => {
          const image = new Image()
          image.src = `data:image/png;base64,${file}`
          await image.decode()
          const { width, height } = image
          const canvas = new OffscreenCanvas(width, height)
          const context = canvas.getContext('2d')
          context.drawImage(image, 0, 0)
          return context.getImageData(0, 0, width, height)
        })
      )
      const isOther = (value, index) => Math.abs(value - other.data[index]) > 24
      const share = one.data.filter(isOther).length / one.data.length
      return {
        size: [one.width, one.height],
        wanted: [other.width, other.height],
        share,
      }
    },
    [picture, screenshot]
  )

/** The picture is what the frame shows, once nothing in it moves any more. */
const assertTrue = async ({ page, frame }, state, motion = 0) => {
  const picture = await takePicture(page)
  await page.waitForTimeout(motion)
  await showWhole(page, frame)
  const screenshot = await page.locator('iframe').screenshot()
  const look = await compare(page, picture, screenshot.toString('base64'))
  assert.deepEqual(look.size, look.wanted, state)
  assert.ok(look.share < 0.002, `${state}: ${look.share * 100}% is different`)
}

const VISUALS = {
  bars: `bars({ title: 'Visits', note: 'In millions', rows: [
    ['Great Smoky Mountains', 12.19, 'strong'], ['Zion', 4.95],
  ] })`,
  lines: `lines({ title: 'Rent', unit: '$', x: [2015, 2020, 2024], series: [
    ['Boston', [2100, 2300, 3100], 'strong'], ['Pittsburgh', [900, 950, 1290]],
  ] })`,
  flow: `flow({ title: 'Permit', nodes: [
      { id: 'ask', title: 'Request', tone: 'strong' },
      { id: 'pay', title: 'Payment', detail: 'By card, within 10 minutes.' },
      { id: 'permit', title: 'Permit', note: 'sent by email' },
    ], links: [['ask', 'pay', 'admitted'], ['pay', 'permit']] })
    dareFrame.waitFor(new Promise((resolve) => setTimeout(resolve, 200))
      .then(() => document.querySelector('button.box').click()))`,
}

test('the picture of a visual is what the frame shows', async () => {
  for (const [name, source] of Object.entries(VISUALS)) {
    for (const dark of [false, true]) {
      const opened = await openFrame({ source, dark })
      await assertTrue(opened, `${name}, ${dark ? 'dark' : 'light'}`)
      await opened.page.close()
    }
  }
})

test('a chart that still moves is finished in the picture', async () => {
  const opened = await openFrame({ source: VISUALS.lines })
  await opened.page.emulateMedia({ reducedMotion: 'no-preference' })
  await opened.frame.evaluate(`document.body.replaceChildren()
    ${VISUALS.lines}`)
  await assertTrue(opened, 'a new chart', 700)
})

const CONTROLS = `<h1>Plan a trip</h1>
  <p><label>Park <input id="park" value="Zion"></label></p>
  <p><label>Days <input id="days" type="range" min="1" max="9" value="2"></label></p>
  <p><label><input id="tent" type="checkbox"> Tent</label>
    <label><input id="cabin" type="radio" checked> Cabin</label></p>
  <p><select id="month"><option>May</option><option>June</option></select></p>
  <p><textarea id="notes">Bring water</textarea></p>
  <canvas id="map" width="300" height="60" style="width: 150px"></canvas>
  <img id="photo" width="60">
  <script>
    const paint = (canvas, color) => {
      const context = canvas.getContext('2d')
      context.fillStyle = color
      context.fillRect(0, 0, 200, 40)
      return canvas
    }
    paint(map, 'teal').toBlob((file) => (photo.src = URL.createObjectURL(file)))
  </script>`

test('what a person has changed on a page is in its picture', async () => {
  const opened = await openFrame({ kind: 'page', source: CONTROLS })
  const { page, frame } = opened
  await frame.fill('#park', 'Acadia & <Glacier>')
  await frame.fill('#days', '7')
  await frame.check('#tent')
  await frame.evaluate(() => (document.getElementById('cabin').checked = false))
  await frame.selectOption('#month', 'June')
  await frame.fill('#notes', 'Bring a map')
  await frame.evaluate(() => document.activeElement.blur())
  await ask(page, { type: 'dare:theme', tokens: DARK, dark: true })
  await assertTrue(opened, 'a changed page')
})

/** The color of a picture at a point of the frame. */
const colorAt = (page, picture, x, y) =>
  page.evaluate(
    async ([file, left, top]) => {
      const image = new Image()
      image.src = `data:image/png;base64,${file}`
      await image.decode()
      const context = new OffscreenCanvas(1, 1).getContext('2d')
      context.drawImage(image, -left * 2, -top * 2)
      return {
        size: [image.width / 2, image.height / 2],
        color: [...context.getImageData(0, 0, 1, 1).data].slice(0, 3),
      }
    },
    [picture, x, y]
  )

test('a page is whole in its picture, also what is out of sight', async () => {
  const { page, frame } = await openFrame({
    kind: 'page',
    width: 380,
    source: `<style>
        body { padding: 0 60px }
        table { margin: 0 }
        .half { height: 50vh }
        @keyframes appear { from { opacity: 0 } }
        .end { background: teal; animation: appear 1s }
        td { min-width: 200px; height: 40px }
      </style>
      <div class="half"></div><div class="half"></div>
      <table><tr><td></td><td></td><td style="background: blue"></td></tr></table>
      <div class="half end"></div>`,
  })
  await frame.evaluate(() => window.scrollTo(0, 999))
  const picture = await takePicture(page)
  const cell = await colorAt(page, picture, 60 + 500, 720)
  assert.deepEqual(cell.color, [0, 0, 255])
  assert.ok(cell.size[0] >= 60 + 600 + 60, `${cell.size}`)
  const end = await colorAt(page, picture, 100, 700 + 41 + 340)
  assert.deepEqual(end.color, [0, 128, 128])
  assert.equal(end.size[1], 700 + 41 + 350)
})

test('a wide table shows whole unless it would cover what is seen', async () => {
  const besideTable = {
    'Zion, the busiest park': 760,
    '<p>Zion</p>': 760,
    '<p style="visibility: hidden">Zion</p>': 760 + 900 - 300,
  }
  for (const [beside, width] of Object.entries(besideTable)) {
    const { page } = await openFrame({
      kind: 'page',
      source: `<div style="display: flex">
          <div style="width: 300px"><table>
            <tr><td style="min-width: 900px; background: blue">Visits</td></tr>
          </table></div>${beside}</div>`,
    })
    // Between the end of the table and that of the text.
    const { size, color } = await colorAt(
      page,
      await takePicture(page),
      326,
      50
    )
    assert.equal(size[0], width, beside)
    assert.deepEqual(color, width > 760 ? [0, 0, 255] : [255, 255, 255], beside)
    await page.close()
  }
})

const TEXT = Array.from(
  { length: 30 },
  (_, day) => `<p>Day ${day} in the parks of the United States.</p>`
).join('')

/** What pages write that an image would not read, or would cut off. */
const HARD_PAGES = {
  'a comment with dashes': '<!-- ---- Header ---- --><h1>Parks</h1>',
  'names that only HTML allows':
    '<div @click="open" :class="day" class="a""><h1>Parks</h1></div>',
  'a body as high as the frame': `<style>html, body { height: 100% }
    body { overflow-x: hidden }</style><h1>Parks</h1>${TEXT}`,
  'a body that scrolls': `<style>body { height: 100vh; overflow: auto }</style>
    <h1>Parks</h1>${TEXT}`,
  'a body that scrolls in a fixed page': `<style>
    html { height: 100%; overflow: hidden }
    body { height: 100%; overflow: auto }</style><h1>Parks</h1>${TEXT}`,
  'a size for all text': `<style>html { font-size: 18px }
    p { font-size: 1rem }</style><h1>Parks</h1>${TEXT}`,
}

test('a page that is hard to copy is whole in its picture', async () => {
  for (const [name, source] of Object.entries(HARD_PAGES)) {
    const opened = await openFrame({ kind: 'page', source })
    await assertTrue(opened, name)
    await opened.page.close()
  }
})

test('a page too long for a sharp picture gets a coarser one', async () => {
  const { page } = await openFrame({
    kind: 'page',
    source: `<style>body, div { margin: 0; padding: 0 }</style>
      <div style="height: 40000px"></div>
      <div style="height: 100px; background: teal"></div>`,
  })
  const picture = await takePicture(page)
  const look = await page.evaluate(async (file) => {
    const image = new Image()
    image.src = `data:image/png;base64,${file}`
    await image.decode()
    const context = new OffscreenCanvas(1, 1).getContext('2d')
    context.drawImage(image, 0, 1 - image.height)
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
    return { scale: image.width / 760, end: [red, green, blue] }
  }, picture)
  assert.ok(look.scale > 1.5 && look.scale < 2, `${look.scale}`)
  assert.deepEqual(look.end, [0, 128, 128])
})

test('the picture of a deck waits for its preview', async () => {
  const opened = await openFrame({
    kind: 'slides',
    width: 380,
    source: `const photo = document.createElement('canvas')
      photo.getContext('2d').fillRect(0, 0, 90, 90)
      const slide = pptx.addSlide()
      slide.addImage({ data: photo.toDataURL(), x: 0.5, y: 0.5, w: 3, h: 2 })
      slide.addText('Visits to Zion', { x: 5, y: 0.5, w: 7, h: 1 })
      slide.addChart('bar', [
        { name: 'Visits', labels: ['2019', '2024'], values: [4.49, 4.95] },
      ], { x: 5, y: 2, w: 7, h: 5 })`,
  })
  await opened.frame.evaluate(() => {
    const later = () => new Promise((resolve) => setTimeout(resolve, 200))
    const { style } = document.body
    dareFrame.preview = dareFrame.preview
      .then(later)
      .then(() => (style.background = 'teal'))
  })
  await assertTrue(opened, 'a deck', 300)
})

test('the page hears when no picture can be made', async () => {
  const { page } = await openFrame({
    kind: 'page',
    source: '<h1>Parks</h1><script>delete window.OffscreenCanvas</script>',
  })
  assert.equal(await takePicture(page), null)
})
