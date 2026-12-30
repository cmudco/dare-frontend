import { listOf, type ChartOption } from './echarts'
import { numberOf, type LinesOptions } from './lines'
import { isDrawable } from './series'

/** The author of a source reads these sentences and can act on them. */
const demand = (isMet: unknown, sentence: string) => {
  if (!isMet) throw new Error(sentence)
}

const COORDINATES = ['undefined', 'none', 'cartesian2d', 'radar', 'view']

export const checkOption = (option?: ChartOption) => {
  demand(option, 'chart() needs option: chart({ option: { series: [...] } }).')
  const series = listOf(option?.series)
  demand(series.length, 'The option has no series, so nothing can be drawn.')
  for (const each of series) {
    demand(isDrawable(each), `There is no "${each.type}" chart here.`)
    demand(
      COORDINATES.includes(`${each.coordinateSystem}`),
      `There is no "${each.coordinateSystem}" coordinate system here.`
    )
  }
  const has = (wanted: string) => series.some(({ type }) => type === wanted)
  demand(
    option?.visualMap || !has('heatmap'),
    'A heatmap needs a visualMap: { min, max, inRange: { color: [...] } }.'
  )
  demand(
    option?.radar || !has('radar'),
    'A radar chart needs radar: { indicator: [{ name, max }] }.'
  )
}

export const checkLines = ({ x, series }: LinesOptions) => {
  demand(
    [x, series, ...listOf(series)].every(Array.isArray) && series.length,
    'lines() needs x: [...] and series: [[name, values], ...].'
  )
  for (const [name, values] of series) {
    demand(
      values?.length === x.length,
      `"${name}" has ${values?.length ?? 'no'} values for ${x.length} places in x.`
    )
    demand(
      values.map(numberOf).some(Number.isFinite),
      `"${name}" has no number to draw.`
    )
  }
}
