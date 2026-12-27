import { number } from 'echarts/core'
import type { Margins, Size } from './geometry'
import { listOf, type ChartOption, type ItemOf } from './echarts'
import { GAP } from './room'

type Series = ItemOf<ChartOption['series']>
type SeriesOf<Type> = Extract<Series, { type?: Type }>

/** What there is to draw in. */
export interface Frame extends Size {
  margins: Margins
  /** From the end of a line to its label. */
  endLabels: number
  /** Whether the series has the picture for itself. */
  isAlone: boolean
  /** Where the pies stand, in pixels from the left. */
  pieCenters: number[]
}

type Placer<Type> = (series: SeriesOf<Type>, frame: Frame) => Series

const HIDE_OVERLAP = { hideOverlap: true }

/** ECharts moves a label only once it has an x of its own. */
const movable = ({ x }: { x: number }) =>
  ({
    x,
    align: 'left',
    verticalAlign: 'middle',
    moveOverlap: 'shiftY',
  }) as const

/** The most that a label at the end of a line may take. */
export const endLabelWidth = (width: number) => width / 3 - 2 * GAP

/** Labels at the ends of lines move apart; others give way to each other. */
const placeLine: Placer<'line'> = (series, { width, endLabels }) => {
  const last = listOf(series.data).length - 1
  return {
    ...series,
    endLabel: {
      // By their first lines, labels keep the order of the lines they name.
      verticalAlign: 'top',
      offset: [0, -10],
      ...series.endLabel,
      distance: GAP + endLabels,
      width: endLabelWidth(width),
    },
    labelLayout:
      series.labelLayout ??
      (({ dataIndex, labelRect }) => {
        // Only the endLabel belongs to no point.
        if (dataIndex === undefined) return { moveOverlap: 'shiftY' }
        return dataIndex === last ? movable(labelRect) : HIDE_OVERLAP
      }),
  }
}

/** Round corners would open gaps between the parts of a stack. */
const placeBar: Placer<'bar'> = (series) => ({
  ...series,
  itemStyle: { ...series.itemStyle, ...(series.stack && { borderRadius: 0 }) },
  labelLayout: HIDE_OVERLAP,
})

/** The least that names beside a pie need on each side. */
const PIE_NAMES = 84
export const LEAST_RADIUS = 32

const centerOf = ({ center }: SeriesOf<'pie'>, width: number) =>
  number.parsePercent(listOf(center)[0] ?? '50%', width)

export const pieCenters = (series: Series[], width: number) =>
  series.flatMap((each) => (each.type === 'pie' ? centerOf(each, width) : []))

/** How far a pie may reach to its sides: to the edge or halfway to the next. */
const roomAside = (x: number, { width, pieCenters }: Frame) =>
  Math.min(
    x,
    width - x,
    ...pieCenters
      .map((other) => Math.abs(other - x) / 2)
      // Rings inside each other share their center.
      .filter((distance) => distance > LEAST_RADIUS)
  )

const placePie: Placer<'pie'> = (series, frame) => {
  const { label, radius = '60%' } = series
  const { width, height, margins, isAlone } = frame
  const aside = roomAside(isAlone ? width / 2 : centerOf(series, width), frame)
  const isHalfRing =
    isAlone && series.startAngle === 180 && series.endAngle === 360
  const depth = height - margins.top - margins.bottom
  // Half a ring stands on the ground, so it may be twice as large.
  const half = Math.min(aside, isHalfRing ? depth : depth / 2)
  const hasNamesInside = /^in/.test(`${label?.position}`)
  const isBeside =
    !hasNamesInside && label?.position !== 'center' && label?.show !== false
  const room = isBeside ? aside - PIE_NAMES : half
  const reach = Math.min(half, Math.max(room, LEAST_RADIUS))
  const shrink = (length: string | number) =>
    typeof length === 'number'
      ? length * (reach / half)
      : (parseFloat(length) / 100) * reach
  return {
    ...series,
    ...margins,
    ...(hasNamesInside && { label: { color: undefined, ...label } }),
    // The source may have left room for a legend, which stands on top here.
    ...(isAlone && { center: ['50%', isHalfRing ? '100%' : '50%'] }),
    radius: Array.isArray(radius) ? radius.map(shrink) : shrink(radius),
  }
}

/** A label wraps before the next of up to four columns of nodes. */
const placeSankey: Placer<'sankey'> = (series, { width, margins }) => {
  const end = width - margins.right
  return {
    ...series,
    ...margins,
    labelLayout: ({ rect, labelRect }) =>
      rect.x + rect.width > end - 1
        ? { width: width / 4, ...movable(labelRect) }
        : { width: width / 4 - 3 * GAP },
  }
}

const placeOther = (series: Series): Series => ({
  ...series,
  labelLayout: HIDE_OVERLAP,
})

type Points = 'scatter' | 'heatmap' | 'radar' | 'boxplot' | 'custom'
type SeriesType = 'line' | 'bar' | 'pie' | 'sankey' | 'treemap' | Points

const PLACERS: { [Type in SeriesType]: Placer<Type> } = {
  line: placeLine,
  bar: placeBar,
  pie: placePie,
  sankey: placeSankey,
  treemap: (series, { margins }) => ({
    ...series,
    ...margins,
    label: { color: undefined, ...series.label },
  }),
  scatter: placeOther,
  heatmap: placeOther,
  radar: placeOther,
  boxplot: placeOther,
  custom: placeOther,
}

export const isDrawable = (series: Series): series is SeriesOf<SeriesType> =>
  `${series.type}` in PLACERS

const place = <Type extends SeriesType>(
  type: Type,
  series: SeriesOf<Type>,
  frame: Frame
) => PLACERS[type](series, frame)

export const placeSeries = (series: Series, frame: Frame): Series =>
  isDrawable(series) && series.type ? place(series.type, series, frame) : series
