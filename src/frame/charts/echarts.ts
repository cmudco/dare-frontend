import * as charts from 'echarts/charts'
import * as components from 'echarts/components'
import { init, use as register, type EChartsType } from 'echarts/core'
import { LabelLayout } from 'echarts/features'
import { SVGRenderer } from 'echarts/renderers'

// Only what is named here gets into the bundle. The linter takes a function
// called use for a React hook.
register([
  charts.BarChart,
  charts.BoxplotChart,
  charts.CustomChart,
  charts.HeatmapChart,
  charts.LineChart,
  charts.PieChart,
  charts.RadarChart,
  charts.SankeyChart,
  charts.ScatterChart,
  charts.TreemapChart,
  components.DatasetComponent,
  components.GridComponent,
  components.LegendComponent,
  components.MarkAreaComponent,
  components.MarkLineComponent,
  components.MarkPointComponent,
  components.RadarComponent,
  components.TooltipComponent,
  components.TransformComponent,
  components.VisualMapComponent,
  LabelLayout,
  SVGRenderer,
])

export { init, type EChartsType }
export type { EChartsOption as ChartOption } from 'echarts'

export type ItemOf<List> = List extends (infer Item)[] ? Item : never

/** ECharts takes one thing without a list around it, and null for none. */
export const listOf = <Item>(value?: Item | Item[] | null): Item[] => {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}
