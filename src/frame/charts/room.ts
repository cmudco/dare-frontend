import type { Size } from './geometry'
import { init, type ChartOption, type EChartsType } from './echarts'

/** What the texts need, in pixels. */
const LENGTHS = [
  'top',
  'right',
  'bottom',
  'left',
  // From an axis to its names, past value labels that reach there.
  'besideNames',
  'belowNames',
  // From the end of a line to its label, past the last name below.
  'endLabels',
  // From the top to the color scale, past the legend.
  'scale',
] as const
export type Room = Record<(typeof LENGTHS)[number], number>

/** ECharts keeps the zlevel of a component on all its shapes. */
export const LAYER = { below: -2, beside: -1, series: 0, legend: 1, scale: 2 }

export const GAP = 8
const LEGEND_GAP = 12
/** The room above a drawing with one row of a legend. */
const ONE_ROW = 30
/** Each round moves the drawing less than the one before. */
const MOST_ROUNDS = 6

/** More rows would press the drawing flat, so they come on top. */
export const fullHeight = (height: number, { top }: Room) =>
  height + Math.max(0, top - ONE_ROW)

/** The boxes of all texts, and of a whole color scale: it may have no text. */
const boxesIn = (chart: EChartsType, layer: number) =>
  chart
    .getZr()
    .storage.getDisplayList(true)
    .filter(({ zlevel }) => zlevel === layer)
    .filter(({ type }) => type === 'tspan' || layer === LAYER.scale)
    .map((shape) => {
      const box = shape.getBoundingRect().clone()
      box.applyTransform(shape.transform)
      const { x, y, width, height } = box
      // ECharts names the shape of an axis title so.
      const isTitle = shape.parent?.anid === 'name'
      // Letters reach below their box.
      const bottom = y + height + 3
      return { left: x, top: y, right: x + width, bottom, isTitle }
    })

type Box = ReturnType<typeof boxesIn>[number]

/** A title moves together with the labels, so it cannot give way to them. */
const isTooClose = (name: Box, label: Box) =>
  !name.isTitle &&
  name.left < label.right &&
  label.left < name.right + GAP &&
  name.top < label.bottom &&
  label.top < name.bottom

const isAtEnd = (name: Box, label: Box) =>
  label.left > (name.left + name.right) / 2

const most = (lengths: number[]) => Math.max(0, ...lengths)

/** How far names must move to be clear of the value labels. */
const reachOf = (
  names: Box[],
  labels: Box[],
  by: (name: Box, label: Box) => number
) =>
  most(
    names.flatMap((name) =>
      labels
        .filter((label) => isTooClose(name, label))
        .map((label) => by(name, label))
    )
  )

const missingAtNames = (below: Box[], beside: Box[], labels: Box[]) => ({
  besideNames: reachOf(
    beside,
    labels,
    (name, label) => name.right + GAP - label.left
  ),
  belowNames: reachOf(below, labels, (name, label) =>
    isAtEnd(name, label) ? 0 : label.bottom - name.top
  ),
  endLabels: reachOf(below, labels, (name, label) =>
    isAtEnd(name, label) ? name.right + GAP - label.left : 0
  ),
})

const missingRoom = (chart: EChartsType, room: Room): Room => {
  const boxesOf = (layer: keyof typeof LAYER) => boxesIn(chart, LAYER[layer])
  const endsOf = (layer: keyof typeof LAYER) =>
    boxesOf(layer).map(({ bottom }) => bottom)
  const [below, beside, labels] = [
    boxesOf('below'),
    boxesOf('beside'),
    boxesOf('series'),
  ]
  const [legend, scale] = [endsOf('legend'), endsOf('scale')]
  const texts = [...below, ...beside, ...labels]
  const highest = Math.min(room.top, ...texts.map(({ top }) => top))
  return {
    ...missingAtNames(below, beside, labels),
    top: most([...legend, ...scale].map((end) => end + LEGEND_GAP)) - highest,
    right: most(texts.map(({ right }) => right - chart.getWidth())),
    bottom: most(texts.map(({ bottom }) => bottom - chart.getHeight())),
    left: most(texts.map(({ left }) => -left)),
    scale: scale.length && most(legend.map((end) => end + GAP)) - room.scale,
  }
}

/** Where a point of the data stands in the drawing, in pixels. */
export type PlaceOf = (point: number[]) => number[]

/** Both axes are even, so two points tell where all others stand. */
const placesIn = (chart: EChartsType): PlaceOf => {
  const [zero, one] = [0, 1].map((value) =>
    [chart.convertToPixel({ gridIndex: 0 }, [value, value]) ?? []].flat()
  )
  return (point) =>
    point.map((value, axis) => zero[axis] + value * (one[axis] - zero[axis]))
}

/** Draws out of sight until every text has its place. */
export const findRoom = (
  optionWith: (room: Room) => ChartOption,
  theme: object,
  size: Size
) => {
  const chart = init(null, theme, { renderer: 'svg', ssr: true, ...size })
  const look = () =>
    chart.setOption({ ...optionWith(room), animation: false }, true)
  const room: Room = {
    top: GAP,
    right: 0,
    bottom: GAP,
    left: 0,
    besideNames: 0,
    belowNames: 0,
    endLabels: 0,
    scale: 0,
  }
  // The first look only asks for the names, which decide how they stand.
  look()
  for (let round = 0; round < MOST_ROUNDS; round++) {
    look()
    const missing = missingRoom(chart, room)
    if (LENGTHS.every((length) => missing[length] < 0.5)) break
    for (const length of LENGTHS) room[length] += Math.max(0, missing[length])
    chart.resize({ ...size, height: fullHeight(size.height, room) })
  }
  const placeOf = placesIn(chart)
  chart.dispose()
  return { room, placeOf }
}
