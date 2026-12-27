import { numberFormatter } from '../core/numbers'
import type { SectionText } from '../core/section'
import type { ChartOption, ItemOf } from './echarts'
import { GAP } from './room'
import { endLabelWidth } from './series'
import { textWidth } from './text'

type Axis = ItemOf<ChartOption['xAxis']>
type Format = (value: number) => string
/** What is no number is a gap; the line goes on to the next value. */
type Line = [name: string, values: (number | null)[], tone?: 'strong']

export interface LinesOptions extends SectionText {
  /** What sits on the number, such as '%'. */
  unit?: string
  height?: number
  format?: Format
  x: (string | number)[]
  series: Line[]
}

/** Below this width, up to three lines have their value under their name. */
const WIDE = 480
const LABEL_SIZE = 13

const STRONG = { color: 'strong', width: 3, weight: 600, z: 3 }
const QUIET = { color: 'muted', width: 2, weight: 400, z: 2 }

/** NaN also for null and blanks, which Number() would take for zero. */
export const numberOf = (value: unknown) => Number(`${value}`.trim() || NaN)

const nameAxis = (names: string[]): Axis => ({
  type: 'category',
  boundaryGap: false,
  data: names,
  axisLabel: { color: 'muted', fontSize: 12, showMaxLabel: true },
})

/** Numbers keep their distances, so a gap between years shows. */
const numberAxis = (numbers: number[]): Axis => ({
  type: 'value',
  min: 'dataMin',
  max: 'dataMax',
  minInterval: numbers.every(Number.isInteger) ? 1 : 0,
  splitLine: { show: false },
  axisPointer: { label: { formatter: ({ value }) => String(value) } },
  axisLabel: { formatter: String, showMinLabel: true, showMaxLabel: true },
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

/** Name and last value, side by side if every line's label has the room. */
const endTexts = (ends: string[][], width: number) => {
  const oneLine = ends.map((end) => end.join('  '))
  const isWide = width >= WIDE || ends.length > 3
  const room = endLabelWidth(width) - GAP
  const isFitting = oneLine.every(
    (text) => textWidth(text, LABEL_SIZE, STRONG.weight) <= room
  )
  return isWide && isFitting ? oneLine : ends.map((end) => end.join('\n'))
}

/** Numbers lie along the bottom by their size, names one after the other. */
const bottomOf = (x: LinesOptions['x']) => {
  const numbers = x.map(numberOf)
  const isByNumber = numbers.every(Number.isFinite) && new Set(numbers).size > 1
  return isByNumber
    ? { places: numbers, xAxis: numberAxis(numbers) }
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

const lineSeries = (
  [name, , tone]: Line,
  data: number[][],
  endText: string
) => {
  const { color, width, weight, z } = tone === 'strong' ? STRONG : QUIET
  return {
    type: 'line' as const,
    name,
    data,
    color,
    z,
    lineStyle: { width },
    showSymbol: data.length === 1,
    endLabel: {
      show: true,
      formatter: () => endText,
      fontSize: LABEL_SIZE,
      fontWeight: weight,
    },
  }
}

export const linesOption = (
  options: LinesOptions,
  width: number
): ChartOption => {
  const { series, unit, format } = options
  const { places, xAxis } = bottomOf(options.x)
  const lines = series.map((line) => pointsOf(line, places))
  const values = lines.flat().map(([, value]) => value)
  const formatValue = format ?? numberFormatter(values, unit)
  const ends = lines.map((points, index) => [
    series[index][0],
    formatValue(points[points.length - 1][1]),
  ])
  const texts = endTexts(ends, width)
  return {
    tooltip: {
      trigger: 'axis',
      order: 'valueDesc',
      valueFormatter: (value) => formatValue(Number(value)),
    },
    xAxis,
    yAxis: scaleOf(ticksFor(values, formatValue), options),
    series: series.map((line, index) =>
      lineSeries(line, lines[index], texts[index])
    ),
  }
}
