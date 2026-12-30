import ELK, { type ElkNode } from 'elkjs/lib/elk.bundled.js'
import type { Measures } from './drawing'
import type { Graph } from './graph'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export type Point = Pick<Rect, 'x' | 'y'>

/** Ways to draw a flow, the best one first. Groups always go down. */
const ATTEMPTS = [
  { direction: 'RIGHT', boxWidth: 170 },
  { direction: 'RIGHT', boxWidth: 145 },
  { direction: 'RIGHT', boxWidth: 120, leastScale: 0.9 },
  { direction: 'RIGHT', boxWidth: 96, leastScale: 0.8 },
  { direction: 'DOWN', boxWidth: 200 },
  { direction: 'DOWN', boxWidth: 150 },
  { direction: 'DOWN', boxWidth: 112, leastScale: 0.95 },
  { direction: 'DOWN', boxWidth: 96, isSingle: true },
]
type Attempt = (typeof ATTEMPTS)[number]

const BESIDE = 12
/** What a band keeps free. Its title fits in the gap above the boxes. */
const TOP = 30
const AROUND = 14

/** As many boxes as fit when they are narrow but still easy to read. */
const mostBesideIn = (room: number) => Math.floor(room / 130) || 1

const elk = new ELK()

const optionsFor = (
  { direction, isSingle }: Attempt,
  mostBeside: number,
  hasBands: boolean
) => ({
  'elk.algorithm': 'layered',
  'elk.direction': direction,
  'elk.partitioning.activate': 'true',
  // Laid out on their own, parts without a link between them would overlap.
  'elk.separateConnectedComponents': 'false',
  'elk.padding': hasBands
    ? `[top=${TOP},left=${AROUND},bottom=${AROUND},right=${AROUND}]`
    : '[top=1,left=1,bottom=1,right=1]',
  'elk.spacing.nodeNode': `${BESIDE}`,
  // Room for the label of the next arrow at the same side.
  'elk.spacing.portPort': '30',
  'elk.layered.spacing.nodeNodeBetweenLayers': hasBands ? '24' : '20',
  'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
  'elk.layered.cycleBreaking.strategy': 'DEPTH_FIRST',
  ...(direction === 'DOWN' && {
    'elk.layered.layering.strategy': 'COFFMAN_GRAHAM',
    'elk.layered.layering.coffmanGraham.layerBound': `${isSingle ? 1 : mostBeside}`,
  }),
  // Closer together, but with more bends.
  ...(isSingle && {
    'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  }),
})

const inPart = (part: number, options = {}) => ({
  layoutOptions: { 'elk.partitioning.partition': `${part}`, ...options },
})
/**
 * The first arrow at a side meets its middle, so boxes in a row stand level.
 * elkjs counts from 1, and top is the left of a flow that goes down.
 */
const firstInMiddle = (side: number) => ({
  'elk.portAlignment.default': 'BEGIN',
  'elk.spacing.individual': `elk.spacing.portsSurrounding:[top=${side / 2 + 1},bottom=12]`,
})
const onTheLine = { layoutOptions: { 'elk.edgeLabels.inline': 'true' } }

/** Where everything goes, in the order of the nodes, links and groups. */
export type Layout = Awaited<ReturnType<typeof layered>>

const layered = async (
  { groups, groupOf, edges }: Graph,
  { room, boxesAt, labels }: Measures,
  attempt: Attempt
) => {
  const sizes = boxesAt(attempt.boxWidth)
  const isFlat = attempt.direction === 'RIGHT'
  /** How many arrows meet a box at its fuller side. */
  const arrowsAt = (box: number) =>
    Math.max(
      edges.filter(({ from, to }) => Math.min(from, to) === box).length,
      edges.filter(({ from, to }) => Math.max(from, to) === box).length
    )
  // Up to three arrows fit from the middle of a side on, 12px apart.
  const tallest = Math.max(
    ...sizes.map(({ height }) => height),
    ...sizes.map((_, box) => 24 * Math.min(3, arrowsAt(box)))
  )
  const mostBeside = mostBesideIn(room)
  // Above the middle of its branches a box needs more bends, and more room.
  const isCentered =
    !isFlat && !attempt.isSingle && !groups.length && mostBeside > 2
  const graph: ElkNode = {
    id: 'flow',
    layoutOptions: {
      ...optionsFor(attempt, mostBeside, groups.length > 0),
      ...(isCentered && {
        'elk.layered.nodePlacement.bk.fixedAlignment': 'BALANCED',
      }),
    },
    children: [
      ...sizes.map(({ width, height }, box) => ({
        id: `${box}`,
        width,
        height: isFlat ? tallest : height,
        ...inPart(
          2 * groupOf[box],
          isCentered || arrowsAt(box) > 3
            ? {}
            : firstInMiddle(isFlat ? tallest : width)
        ),
      })),
      // Between two groups, a box that nobody sees keeps their bands apart.
      ...groups.slice(1).map((_, index) => ({
        id: `space ${index}`,
        width: 1,
        height: 28,
        ...inPart(2 * index + 1),
      })),
    ],
    edges: edges.map(({ from, to, label }, index) => ({
      id: `link ${index}`,
      sources: [`${from}`],
      targets: [`${to}`],
      // If one has to bend, it is the way back.
      layoutOptions: {
        'elk.layered.priority.straightness': to > from ? '1' : '0',
      },
      // Without its text, elkjs leaves a label out.
      labels: label ? [{ text: label, ...labels[index], ...onTheLine }] : [],
    })),
  }
  const drawn = await elk.layout(graph)
  const { width = 0, height = 0, children = [], edges: links = [] } = drawn
  const boxes = children.slice(0, sizes.length) as Rect[]
  const spare = Math.max(0, room - width)
  return {
    width,
    height,
    boxes,
    routes: links.map(({ sections }) => {
      const { startPoint, bendPoints = [], endPoint } = sections![0]
      return [startPoint, ...bendPoints, endPoint]
    }),
    labels: links.map((link) => link.labels?.[0] as Rect | undefined),
    bands: groups.map((_, group) => {
      const own = boxes.filter((_, box) => groupOf[box] === group)
      const y = Math.min(...own.map((box) => box.y)) - TOP
      const end = Math.max(...own.map((box) => box.y + box.height)) + AROUND
      return { x: -spare / 2, y, width: width + spare, height: end - y }
    }),
  }
}

/** With three boxes above each other, a flow to the right has holes. */
const hasHoles = ({ direction }: Attempt, { height, boxes }: Layout) =>
  direction === 'RIGHT' && height > 2.5 * boxes[0].height

/** The first attempt that fits, or else the narrowest drawing. */
export const layOut = async (graph: Graph, measures: Measures) => {
  const layouts: Layout[] = []
  const isWide = mostBesideIn(measures.room) > 2
  for (const attempt of ATTEMPTS) {
    if (graph.groups.length && attempt.direction === 'RIGHT') continue
    const layout = await layered(graph, measures, attempt)
    if (isWide && hasHoles(attempt, layout)) continue
    const leastWidth = layout.width * (attempt.leastScale ?? 1)
    if (leastWidth <= measures.room) return layout
    layouts.push(layout)
  }
  return layouts.reduce((a, b) => (b.width < a.width ? b : a))
}
