/**
 * pptx-renderer 1.4 misreads the charts that PptxGenJS writes. Each fix here
 * can go once the library shows its chart like PowerPoint. The patterns fit
 * the XML of one version, so package.json pins both.
 */
import type { EChartsType } from 'echarts/core'
import { format, isValidFormat } from 'numfmt'

const REWRITES: [written: RegExp, readable: string][] = [
  // Names come in levels, even a single list; the library sees no names then.
  [/<c:lvl>(.*?)<\/c:lvl>.*?(?=<\/c:multiLvlStrCache>)/gs, '$1'],
  [/c:multiLvlStr/g, 'c:str'],
  // Every slice of a pie has the label settings; those of the pie are unused.
  [
    /<c:dLbls><c:dLbl> <c:idx val="0"\/>(.*?)<\/c:dLbl>.*?(?=<\/c:dLbls>)/gs,
    '<c:dLbls>$1<c:dLblPos val="ctr"/>',
  ],
  // Low names belong at the edge; a crossing draws them over negative bars.
  [/(<c:tickLblPos val="low"\/>.*?)<c:crosses val="autoZero"\/>/gs, '$1'],
]

/** The XML of a chart, before the library reads it. */
export const readableChart = (xml: string) =>
  REWRITES.reduce(
    (result, [written, readable]) => result.replace(written, readable),
    xml
  )

/** With a code that Excel cannot read, such as 0.0M, the number is plain. */
const printed = (value: number, code: string) =>
  format(isValidFormat(code) ? code : 'General', value)

/** What ECharts knows about the point that a label belongs to. */
interface LabelPoint {
  dataIndex: number
  name: string
  seriesName: string
  /** From 0 to 100, only in a pie. */
  percent?: number
}

const valueOf = (parent: Element, tag: string) =>
  parent.querySelector(`:scope > ${tag}`)?.getAttribute('val') ?? ''

const formatCode = (parent: Element) =>
  parent
    .querySelector(':scope > numFmt:not([formatCode="General"])')
    ?.getAttribute('formatCode')

const labelFormatter = (labels: Element, values: number[], code: string) => {
  const shows = (part: string) =>
    labels.querySelector(`:scope > ${part}[val="1"]`) !== null
  return ({ dataIndex, name, seriesName, percent = 0 }: LabelPoint) =>
    [
      shows('showSerName') && seriesName,
      shows('showCatName') && name,
      shows('showVal') && printed(values[dataIndex], code),
      shows('showPercent') && printed(percent / 100, code),
    ]
      .filter(Boolean)
      .join('\n')
}

const OUTSIDE_LABELS =
  'barChart:has(> grouping[val="clustered"]) > ser:not(:has(dLblPos))'

const seriesOption = (series: Element) => {
  const labels = series.querySelector('dLbls')
  const code = labels && formatCode(labels)
  const values = [...series.querySelectorAll(':is(val, yVal) v')].map((value) =>
    Number(value.textContent)
  )
  return {
    // ECharts finds a series by its name; the library sorts them by type.
    name: series.querySelector('tx v')?.textContent,
    label: {
      ...(series.matches(OUTSIDE_LABELS) && { position: 'outside' }),
      ...(code && { formatter: labelFormatter(labels, values, code) }),
    },
  }
}

/** The library forgets the limits of a hidden axis. */
const axisLimits = (axis: Element) =>
  Object.fromEntries(
    [...axis.querySelectorAll('scaling > :is(min, max)')].map((limit) => [
      limit.localName,
      Number(limit.getAttribute('val')),
    ])
  )

const valueAxisOption = (axis: Element) => {
  const code = formatCode(axis)
  return {
    ...axisLimits(axis),
    ...(code && {
      axisLabel: { formatter: (value: number) => printed(value, code) },
    }),
  }
}

/** The library numbers value axes in this order of the charts on them. */
const DRAWING_ORDER = ['barChart', 'lineChart', 'areaChart']

const rankOf = (axis: Element) => {
  const user = `axId[val="${valueOf(axis, 'axId')}"]`
  return DRAWING_ORDER.findIndex((type) =>
    axis.parentElement?.querySelector(`${type} > ${user}`)
  )
}

/** ECharts has x and y axes for every chart but a radar. */
const valueAxes = (chart: Element, sides: Record<string, string>) =>
  [...chart.querySelectorAll('plotArea:not(:has(radarChart)) > valAx')]
    .filter((axis) => valueOf(axis, 'axPos') in sides)
    .sort((one, other) => rankOf(one) - rankOf(other))
    .map((axis) => ({
      position: sides[valueOf(axis, 'axPos')],
      ...valueAxisOption(axis),
    }))

/** Two charts share their names; the library may draw the hidden double. */
const HIDDEN_NAMES = 'catAx:has(> delete[val="0"]) ~ catAx > delete[val="1"]'

/** The axes along the bottom and top hold either names or values. */
const horizontalAxes = (chart: Element) =>
  chart.querySelector(HIDDEN_NAMES)
    ? { axisLabel: { show: true } }
    : valueAxes(chart, { b: 'bottom', t: 'top' })

/** Here nothing leaves room for the number beside the longest bar. */
const FULL_WIDTH_BARS =
  'chart:not(:has(legendPos[val="r"], valAx > scaling > max)) barDir[val="bar"]'

const corrections = (chart: Element) => ({
  animation: false,
  tooltip: { show: false },
  series: [...chart.querySelectorAll('ser')].map(seriesOption),
  xAxis: horizontalAxes(chart),
  yAxis: valueAxes(chart, { l: 'left', r: 'right' }),
  ...(chart.querySelector(FULL_WIDTH_BARS) && { grid: { right: 56 } }),
})

/** The library draws a legend with theme colors; ECharts knows the slices. */
const replaceLegend = (drawn: EChartsType) => {
  const legend = drawn.getDom().nextElementSibling
  legend?.remove()
  drawn.setOption({ legend: { show: legend !== null } })
}

/** Once a chart is drawn. One that fails must not cost the others theirs. */
export const correctChart = (drawn: EChartsType, chart: Element) => {
  try {
    drawn.setOption(corrections(chart))
    if (chart.querySelector('pieChart, doughnutChart')) replaceLegend(drawn)
  } catch (error) {
    console.error(error)
  }
}
