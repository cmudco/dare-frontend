/** Runs before a source and keeps what it asks the toolkit to draw. */
const RECORDER = `{
  window.drawn = {}
  for (const name of ['chart', 'flow']) {
    const draw = window[name]
    if (!draw) continue
    window[name] = (...given) => {
      drawn[name] = given[given.length - 1]
      return draw(...given)
    }
  }
}`

/** A source whose drawings can be compared with what it asked for. */
export const recorded = (kind, source) =>
  kind === 'page'
    ? `<script>${RECORDER}</script>${source}`
    : `${RECORDER}\n${source}`

/** Runs in the browser and names texts cut off, on each other or on a slider. */
export const textFlaws = () => {
  const isShown = (parent) =>
    !parent.closest('script, style') &&
    parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  const isTilted = (parent) => Math.abs(parent.getCTM?.()?.b ?? 0) > 0.01

  /** What is left of a line where parents scroll or hide what is too long. */
  const clipped = (line, parent) => {
    let { left, right, top, bottom } = line
    for (let box = parent; box !== document.body; box = box.parentElement) {
      if (getComputedStyle(box).overflowX === 'visible') continue
      const edge = box.getBoundingClientRect()
      left = Math.max(left, edge.left)
      right = Math.min(right, edge.right)
      top = Math.max(top, edge.top)
      bottom = Math.min(bottom, edge.bottom)
    }
    return { left, right, top, bottom }
  }
  const linesOf = (node) => {
    const parent = node.parentElement
    if (!node.data.trim() || !isShown(parent)) return []
    const range = document.createRange()
    range.selectNodeContents(node)
    const picture = parent.closest('svg')?.getBoundingClientRect()
    return [...range.getClientRects()].map((line) => ({
      ...(picture ? line.toJSON() : clipped(line, parent)),
      words: node.data.trim(),
      picture,
      isTilted: isTilted(parent),
    }))
  }

  const isReadable = ({ left, right, top, bottom }) =>
    right - left > 1 && bottom - top > 1
  const isCutOff = ({ left, right, top, bottom, picture }) =>
    left < -1 ||
    right > innerWidth + 1 ||
    (picture &&
      (left < picture.left - 1 ||
        right > picture.right + 1 ||
        top < picture.top - 3 ||
        bottom > picture.bottom + 3))
  const collide = (one, other) => {
    const height = Math.min(one.bottom - one.top, other.bottom - other.top)
    return (
      Math.min(one.right, other.right) - Math.max(one.left, other.left) > 1 &&
      Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) >
        height / 4
    )
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const lines = []
  while (walker.nextNode()) lines.push(...linesOf(walker.currentNode))
  const seen = lines.filter(isReadable)
  const straight = seen.filter((line) => !line.isTilted)
  const sliders = [...document.querySelectorAll('input[type="range"]')].map(
    (slider) => slider.getBoundingClientRect()
  )
  return [
    ...seen.filter(isCutOff).map(({ words }) => `cut off: ${words}`),
    ...straight.flatMap((one, index) =>
      straight
        .slice(index + 1)
        .filter((other) => collide(one, other))
        .map((other) => `${one.words} is on ${other.words}`)
    ),
    ...straight
      .filter((line) => sliders.some((slider) => collide(line, slider)))
      .map(({ words }) => `${words} is on a slider`),
  ]
}

/** Runs in the browser and names what an axis should name and does not. */
export const missingNames = () => {
  const { option = {} } = window.drawn.chart ?? {}
  const compact = (text) => String(text).replace(/\s/g, '')
  const shown = compact(
    [...document.querySelectorAll('svg text')]
      .map((text) => text.textContent)
      .join('')
  )
  const namesOn = ({ data = [], axisLabel = {} }) =>
    data.map((name, index) =>
      typeof axisLabel.formatter === 'function'
        ? (axisLabel.formatter(name, index) ?? '')
        : name
    )
  return [option.xAxis ?? [], option.yAxis ?? []]
    .flat()
    .map(namesOn)
    .filter((names) => !names.every((name) => /\d/.test(name)))
    .flatMap((names) => names.filter((name) => !shown.includes(compact(name))))
}

/** Runs in the browser and names what must not be in a flow. */
export const flowFlaws = () => {
  const partsOf = (selector) =>
    [...document.querySelectorAll(`.flow ${selector}`)].map((part) => {
      const { left, right, top, bottom } = part.getBoundingClientRect()
      const text = (part.querySelector('b') ?? part).textContent
      return { part, text, left, right, top, bottom }
    })
  const pointsAlong = (line, text) => {
    const toScreen = line.getScreenCTM()
    const length = line.getTotalLength()
    const steps = Math.ceil(length / 3)
    return Array.from({ length: steps + 1 }, (_, step) => {
      const at = line.getPointAtLength((length * step) / steps)
      const { x, y } = at.matrixTransform(toScreen)
      return { text, left: x, right: x, top: y, bottom: y }
    })
  }
  /** How far the first part must reach into the second one to be on it. */
  const isOn = (a, b, depth = 1) =>
    a.left < b.right - depth &&
    b.left < a.right - depth &&
    a.top < b.bottom - depth &&
    b.top < a.bottom - depth
  const pairs = (list, others = list) =>
    list.flatMap((a, index) =>
      others
        .slice(others === list ? index + 1 : 0)
        .filter((b) => isOn(a, b))
        .map((b) => ({ text: `${a.text} | ${b.text}` }))
    )
  const linesBehind = (part) =>
    lines.filter((points) => points.some((point) => isOn(point, part))).length
  const isInside = (a, b) =>
    a.left >= b.left &&
    a.right <= b.right &&
    a.top >= b.top &&
    a.bottom <= b.bottom

  const { nodes, links = [], groups = [] } = window.drawn.flow
  const boxes = partsOf('.box')
  const bands = partsOf('.band')
  const labels = partsOf('.label:not(:empty)')
  const lines = partsOf('.arrow').map(({ part }, index) =>
    pointsAlong(part, `line ${links[index].slice(0, 2).join(' to ')}`)
  )
  const parts = [...boxes, ...labels, ...bands, ...lines.flat()]
  const [stage] = partsOf('.stage')
  const used = groups.filter(({ id }) =>
    nodes.some(({ group }) => group === id)
  )
  const bandOf = (box) => {
    const { group } = nodes[boxes.indexOf(box)]
    return bands[used.findIndex(({ id }) => id === group)]
  }
  const touches = (point, id) =>
    isOn(point, boxes[nodes.findIndex((node) => node.id === id)], -2)
  const isTrue = (line) => {
    const [from, to] = links[lines.indexOf(line)]
    return touches(line[0], from) && touches(line[line.length - 1], to)
  }
  const flaws = {
    'boxes on boxes': pairs(boxes),
    'bands on bands': pairs(bands),
    'labels on labels': pairs(labels),
    'labels on boxes': pairs(labels, boxes),
    'labels on titles': pairs(labels, partsOf('.band span')),
    'titles past their band': partsOf('.band span').filter(
      (title, index) => !isInside(title, bands[index])
    ),
    'boxes outside their band': boxes.filter(
      (box) => used.length && !isInside(box, bandOf(box))
    ),
    'arrows off their boxes': lines
      .filter((line) => !isTrue(line))
      .map(([start]) => start),
    'arrowheads on arrowheads': pairs(
      lines.map((line) => {
        const { text, left, top } = line[line.length - 1]
        return { text, left, right: left + 10, top, bottom: top + 10 }
      })
    ),
    'lines behind boxes': boxes.filter(linesBehind),
    // elkjs puts the label of a link to its own box beside the line.
    'labels on other lines': labels.filter((label) => {
      const [from, to] = links.filter(([, , text]) => text)[
        labels.indexOf(label)
      ]
      return linesBehind(label) !== (from === to ? 0 : 1)
    }),
    'past the edge': parts.filter(
      ({ left, right }) => left < 0 || right > innerWidth
    ),
    'past the drawing': parts.filter(
      ({ top, bottom }) => top < stage.top - 1 || bottom > stage.bottom + 1
    ),
    'text past its box': boxes.filter(
      ({ part }) => part.scrollHeight > part.clientHeight + 1
    ),
  }
  const scale = (stage.right - stage.left) / stage.part.offsetWidth
  return [
    ...(scale < 0.7 ? [`scaled to ${scale}`] : []),
    ...Object.entries(flaws).flatMap(([flaw, list]) =>
      [...new Set(list.map(({ text }) => text))].map(
        (text) => `${flaw}: ${text}`
      )
    ),
  ]
}

/** Names all that is wrong in a frame with a recorded source. */
export const flawsIn = async (frame, source) => {
  await frame.waitForSelector('.flow.pending', { state: 'detached' })
  return [
    ...(await frame.evaluate(textFlaws)),
    ...(/\bchart\(/.test(source) ? await frame.evaluate(missingNames) : []),
    ...(/\bflow\(/.test(source) ? await frame.evaluate(flowFlaws) : []),
  ]
}

/** Tries each choice that a page offers and names what is wrong then. */
export const flawsOfChoices = async (frame, source) => {
  const flaws = []
  for (const choice of await frame.locator('.seg button').all()) {
    await choice.evaluate((button) => button.click())
    flaws.push(...(await flawsIn(frame, source)))
  }
  return flaws
}
