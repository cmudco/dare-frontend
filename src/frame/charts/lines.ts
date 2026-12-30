import { namedColor, type Tone } from '../core/namedColors'
import { numberFormatter } from '../core/numbers'
import type { SectionText } from '../core/section'
import type { ChartOption, ItemOf } from './echarts'
import { nameLines } from './names'
import { GAP, type PlaceOf } from './room'
import { textWidth } from './text'

type Axis = ItemOf<ChartOption['xAxis']>
type Format = (value: number) => string
/** What is no number is a gap; the line goes on to the next value. */
type Line = [name: string, values: (number | null)[], tone?: Tone]

export interface LinesOptions extends SectionText {
  /** What sits on the number, such as '%'. */
  unit?: string
  height?: number
  format?: Format
  x: (string | number)[]
  series: Line[]
}

/** So few places all have their name, and so few points their dot. */
const [FEW_NAMES, FEW_DOTS] = [8, 12]

/** NaN also for null and blanks, which Number() would take for zero. */
export const numberOf = (value: unknown) => Number(`${value}`.trim() || NaN)

const nameAxis = (names: string[]): Axis => ({
  type: 'category',
  boundaryGap: false,
  data: names,
  axisLabel: { color: 'muted', fontSize: 12, showMaxLabel: true },
})

/** The numbers whose label does not lie on that of the first or the last. */
const clearOfEnds = (numbers: number[], placeOf: PlaceOf) => {
  const ends = [Math.min(...numbers), Math.max(...numbers)]
  const isClear = (one: number, other: number) => {
    const distance = Math.abs(placeOf([one])[0] - placeOf([other])[0])
    const labels = textWidth(`${one}`, 12) + textWidth(`${other}`, 12)
    return distance > labels / 2 + 2 * GAP
  }
  return numbers.filter(
    (number) =>
      ends.includes(number) || ends.every((end) => isClear(number, end))
  )
}

/** Numbers keep their distances, so a gap between years shows. */
const numberAxis = (numbers: number[], placeOf: PlaceOf): Axis => ({
  type: 'value',
  min: 'dataMin',
  max: 'dataMax',
  minInterval: numbers.every(Number.isInteger) ? 1 : 0,
  splitLine: { show: false },
  axisPointer: { label: { formatter: ({ value }) => String(value) } },
  axisLabel: {
    formatter: String,
    showMinLabel: true,
    showMaxLabel: true,
    // A year in between would look as if it had a value.
    ...(numbers.length <= FEW_NAMES && {
      customValues: clearOfEnds(numbers, placeOf),
    }),
  },
})

/** Without the last digits that computers add, as in 0.1 * 3. */
const exact = (value: number) => Number(value.toPrecision(12))

const roundStep = (roughly: number) => {
  const power = 10 ** Math.floor(Math.log10(roughly))
  const factor = [1, 2, 5].find((round) => round * power >= roughly) ?? 10
  return factor * power
}

/** Round numbers around the values, so far apart that their labels differ. */
export const ticksAround = (
  lowest: number,
  highest: number,
  label: Format,
  step = roundStep((highest - lowest) / 5 || 1)
): number[] => {
  const first = Math.floor(exact(lowest / step))
  const last = Math.max(first + 1, Math.ceil(exact(highest / step)))
  const ticks = Array.from({ length: last - first + 1 }, (_, index) =>
    exact((first + index) * step)
  )
  const isDistinct = new Set(ticks.map(label)).size === ticks.length
  return isDistinct || step > 2 * (highest - lowest)
    ? ticks
    : ticksAround(lowest, highest, label, roundStep(step * 1.5))
}

/** The scale starts at zero, unless that would squeeze the lines flat. */
const ticksFor = (values: number[], format: Format) => {
  const sizes = values.map(Math.abs)
  const [least, most] = [Math.min(...sizes), Math.max(...sizes)]
  const isFarFromZero = least > most / 2 && least < most
  const marks = isFarFromZero ? values : [0, ...values]
  return ticksAround(Math.min(...marks), Math.max(...marks), format)
}

/** Numbers lie along the bottom by their size, names one after the other. */
const bottomOf = (x: LinesOptions['x'], placeOf: PlaceOf) => {
  const numbers = x.map(numberOf)
  const isByNumber = numbers.every(Number.isFinite) && new Set(numbers).size > 1
  return isByNumber
    ? { places: numbers, xAxis: numberAxis(numbers, placeOf) }
    : { places: x.map((_, index) => index), xAxis: nameAxis(x.map(String)) }
}

/** The points of a line from left to right, without its gaps. */
const pointsOf = ([, values]: Line, places: number[]) =>
  places
    .map((place, index) => [place, numberOf(values[index])])
    .filter(([, value]) => Number.isFinite(value))
    .sort(([one], [other]) => one - other)

const scaleOf = (ticks: number[], { unit = '', format }: LinesOptions) => {
  // A word would repeat on every line of the scale; a sign belongs there.
  const sign = unit.trim().length > 1 ? '' : unit
  return {
    type: 'value' as const,
    min: ticks[0],
    max: ticks[ticks.length - 1],
    interval: ticks[1] - ticks[0],
    axisLabel: { formatter: format ?? numberFormatter(ticks, sign) },
  }
}

/** Before the first look, everything seems to have its place. */
const farApart: PlaceOf = ([x, y]) => [x * 1e6, -y * 1e6]

export const linesOption = (
  options: LinesOptions,
  width: number,
  placeOf = farApart
): ChartOption => {
  const { series, unit, format } = options
  const { places, xAxis } = bottomOf(options.x, placeOf)
  const lines = series.map((line) => pointsOf(line, places))
  const values = lines.flat().map(([, value]) => value)
  const formatValue = format ?? numberFormatter(values, unit)
  const yAxis = scaleOf(ticksFor(values, formatValue), options)
  const ends = series.map(([name, , tone], index) => {
    const point = lines[index][lines[index].length - 1]
    return {
      name,
      text: `${name}  ${formatValue(point[1])}`,
      y: placeOf(point)[1],
      isAtEdge: point[0] === Math.max(...places),
      isStrong: tone === 'strong',
      color: namedColor(tone),
    }
  })
  const { looks, legend } = nameLines(ends, width)
  return {
    tooltip: {
      trigger: 'axis',
      order: 'valueDesc',
      valueFormatter: (value) => formatValue(Number(value)),
    },
    legend,
    xAxis,
    yAxis,
    series: looks.map((look, index) => ({
      ...look,
      type: 'line' as const,
      name: ends[index].name,
      data: lines[index],
      symbolSize: 6,
      showSymbol: places.length <= FEW_DOTS || lines[index].length === 1,
    })),
  }
}
