import { element, svgElement } from '../core/element'
import type { Graph } from './graph'
import type { Layout, Point, Rect } from './layout'
import type { FlowNode } from './types'

const CORNER = 8
const ARROW = '<path class="arrow" marker-end="url(#flow-head)"/>'
const HEAD = `<marker id="flow-head" viewBox="-7 -5 8 10" markerWidth="8"
  markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
  <path d="M-6-4L0 0L-6 4"/></marker>`

/** Ends the text of a box and tells what the picture shows, for the blind. */
const sentencesFor = (box: number, nodes: FlowNode[], graph: Graph) => {
  const { groups, groupOf, edges } = graph
  const goals = edges
    .filter(({ from }) => from === box)
    .map(({ to, label }) => nodes[to].title + (label ? `: ${label}` : ''))
  const place = groups.length ? [`In ${groups[groupOf[box]].title}.`] : []
  const links = goals.length ? [`Leads to ${goals.join('; ')}.`] : []
  return ['.', ...place, ...links].join(' ')
}

const createBox = (
  { id, title, note, tone, detail }: FlowNode,
  sentences: string
): HTMLElement => {
  const told = element('i', { textContent: sentences })
  const box = element(
    detail ? 'button' : 'div',
    { className: `box ${tone ?? ''}` },
    element('b', { textContent: title }),
    note ? element('span', { textContent: note }, told) : told
  )
  box.dataset.id = id
  return box
}

/** The elements of a flow, in the order of its groups, nodes and links. */
export type Drawing = ReturnType<typeof createDrawing>

export const createDrawing = (nodes: FlowNode[], graph: Graph) => {
  const { groups, edges } = graph
  const bands = groups.map(({ title }) =>
    element(
      'div',
      { className: 'band' },
      element('span', { textContent: title })
    )
  )
  const labels = edges.map(({ label = '' }) =>
    element('span', { className: 'label', textContent: label, hidden: !label })
  )
  const boxes = nodes.map((node, box) =>
    createBox(node, sentencesFor(box, nodes, graph))
  )
  const picture = svgElement('svg', {})
  picture.innerHTML = HEAD + ARROW.repeat(edges.length)
  const arrows = [...picture.querySelectorAll<SVGPathElement>('.arrow')]
  arrows.forEach((arrow, index) =>
    arrow.classList.toggle('dashed', edges[index].style === 'dashed')
  )
  // The sentences of the boxes say all this.
  for (const part of [...bands, picture, ...labels]) part.ariaHidden = 'true'
  const stage = element('div', { className: 'stage' }, ...bands, picture)
  stage.append(...boxes, ...labels)
  const root = element(
    'div',
    { className: 'flow fluid pending' },
    element('div', { className: 'drawn' }, stage)
  )
  return { root, stage, bands, boxes, arrows, labels }
}

/** The room there is, and what the text needs whatever size it has now. */
export type Measures = ReturnType<typeof measure>

export const measure = ({ root, stage, boxes, labels }: Drawing) => {
  const sizesAt = (mostWidth: number, parts: HTMLElement[]) => {
    stage.style.setProperty('--most-width', `${mostWidth}px`)
    stage.classList.add('measured')
    const sizes = parts.map((part) => {
      const { width, height } = getComputedStyle(part)
      return { width: Math.ceil(parseFloat(width)), height: parseFloat(height) }
    })
    stage.classList.remove('measured')
    return sizes
  }
  /** Boxes of one width, no wider than this unless a word needs more. */
  const boxesAt = (mostWidth: number) => {
    const sizes = sizesAt(mostWidth, boxes)
    const width = Math.max(...sizes.map((size) => size.width))
    return sizes.map(({ height }) => ({ width, height }))
  }
  const room = root.clientWidth
  return { room, boxesAt, labels: sizesAt(Math.min(120, room / 5), labels) }
}

/** A line along the points, all level or upright, with rounded corners. */
export const roundedPath = (points: Point[]) => {
  const near = (from: number, to: number) =>
    from + Math.max(-CORNER, Math.min(CORNER, (to - from) / 2))
  const parts = points.map(({ x, y }, index) => {
    const [start, end] = [points[index - 1], points[index + 1]].map(
      (side) => side && `${near(x, side.x)} ${near(y, side.y)}`
    )
    return start && end ? `${start}Q${x} ${y} ${end}` : `${x} ${y}`
  })
  return `M${parts.join('L')}`
}

const moveTo = (part: HTMLElement, { x, y, width, height }: Rect) =>
  Object.assign(part.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${width}px`,
    height: `${height}px`,
  })

/** Puts everything in its place, and the drawing in place of older ones. */
export const show = (drawing: Drawing, layout: Layout, room: number) => {
  const { root, stage, bands, boxes, arrows, labels } = drawing
  const { width, height } = layout
  // What is wider than the room gets smaller, and leaves no gap below.
  const scale = Math.min(1, room / width)
  moveTo(stage, { x: 0, y: 0, width, height })
  stage.style.transform = `scale(${scale})`
  stage.style.marginBottom = `${height * (scale - 1)}px`
  layout.bands.forEach((rect, index) => moveTo(bands[index], rect))
  layout.boxes.forEach((rect, index) => moveTo(boxes[index], rect))
  layout.labels.forEach((rect, index) => rect && moveTo(labels[index], rect))
  layout.routes.forEach((route, index) =>
    arrows[index].setAttribute('d', roundedPath(route))
  )
  while (root.previousSibling) root.previousSibling.remove()
  root.classList.remove('pending')
}
