import type { NamedColor } from '../core/namedColors'
import type { ChartOption } from './echarts'
import { GAP } from './room'
import { endLabelWidth } from './series'
import { textWidth, wrapWords } from './text'

export interface LineEnd {
  name: string
  /** The name with the last value. */
  text: string
  /** Where the line ends, in pixels from the top. */
  y: number
  /** Whether it goes on to the last place; else others may cross its name. */
  isAtEdge: boolean
  isStrong: boolean
  /** A color of its own. */
  color?: NamedColor
}

const [SIZE, HEIGHT] = [13, 16]
/** The piece of a line before its name in the legend. */
const SAMPLE = 24
/** The least width of a drawing with names beside its lines. */
const WIDE = 420
/** So far a name may stand above or below the end of its line. */
const NEAR = 6

const styleOf = ({ isStrong }: LineEnd) => ({
  color: 'text',
  fontSize: SIZE,
  lineHeight: HEIGHT,
  fontWeight: isStrong ? 600 : 400,
})

const lookOf = (isStrong: boolean, color: string, isDashed = false) => ({
  color,
  z: isStrong ? 3 : 2,
  lineStyle: { width: isStrong ? 3 : 2, type: isDashed ? [5, 3] : undefined },
})

/** Moves names apart that lie on each other, each as little as it can. */
const spreadOut = (ends: number[]) => {
  const places = [...ends]
  for (let round = 0; round < 50; round++) {
    for (let below = 1; below < places.length; below++) {
      const gap = places[below] - places[below - 1]
      const move = Math.max(0, HEIGHT - gap) / 2
      places[below - 1] -= move
      places[below] += move
    }
  }
  return places
}

/** Each name at the end of its line, if all of them have their place there. */
const besideLines = (ends: LineEnd[], sorted: LineEnd[], width: number) => {
  const places = spreadOut(sorted.map(({ y }) => y))
  const moves = ends.map((end) => places[sorted.indexOf(end)] - end.y)
  const room = endLabelWidth(width) - GAP
  const hasPlaces =
    width >= WIDE &&
    ends.every(({ isAtEdge }) => isAtEdge) &&
    ends.every(({ text }) => textWidth(text, SIZE, 600) <= room) &&
    moves.every((move) => Math.abs(move) <= NEAR)
  if (!hasPlaces) return
  return ends.map((end, index) => ({
    ...lookOf(end.isStrong, end.color ?? (end.isStrong ? 'strong' : 'muted')),
    endLabel: {
      ...styleOf(end),
      show: true,
      formatter: () => end.text,
      padding: 0,
      verticalAlign: 'middle' as const,
      offset: [0, moves[index]],
    },
    // ECharts must not move them once more.
    labelLayout: {},
  }))
}

const COLORS = ['c1', 'c2', 'c3', 'c4', 'c5']

/** A color for each line; once all are used, they come again with dashes. */
const inColors = (ends: LineEnd[]) => {
  const hasStrong = ends.some(({ isStrong }) => isStrong)
  // The first color is the strong one.
  const colorsFor = (isStrong: boolean) =>
    isStrong ? COLORS.slice(0, 1) : COLORS.slice(hasStrong ? 1 : 0)
  return ends.map((end) => {
    if (end.color) return lookOf(end.isStrong, end.color)
    const colors = colorsFor(end.isStrong)
    const alike = ends.filter(({ isStrong }) => isStrong === end.isStrong)
    const place = alike.indexOf(end)
    const isDashed = Math.floor(place / colors.length) % 2 === 1
    return lookOf(end.isStrong, colors[place % colors.length], isDashed)
  })
}

/** All names above the lines, from the highest end to the lowest. */
const legendOf = (sorted: LineEnd[], width: number) => {
  const texts = new Map(sorted.map(({ name, text }) => [name, text]))
  return {
    icon: 'inherit',
    itemWidth: SAMPLE,
    itemGap: 14,
    data: sorted.map((end) => ({ name: end.name, textStyle: styleOf(end) })),
    formatter: (name: string) =>
      wrapWords(texts.get(name) ?? name, SIZE, width - SAMPLE - GAP, 600),
  }
}

/** A name that is not beside its own line would be false, so then none is. */
export const nameLines = (ends: LineEnd[], width: number) => {
  const sorted = [...ends].sort((one, other) => one.y - other.y)
  const looks = besideLines(ends, sorted, width)
  if (looks) return { looks }
  const legend: ChartOption['legend'] = legendOf(sorted, width)
  return { looks: inColors(ends), legend }
}
