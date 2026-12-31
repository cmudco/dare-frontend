import { helper } from 'echarts/core'
import type { Margins, Size } from './geometry'
import { hasNames, horizontalAxis, verticalAxis } from './axes'
import { dotNames } from './dots'
import { listOf, type ChartOption, type ItemOf } from './echarts'
import { fullHeight, LAYER, type Room } from './room'
import { LEAST_RADIUS, pieCenters, placeSeries } from './series'
import { wrapWords } from './text'

type XAxis = ItemOf<ChartOption['xAxis']>
type YAxis = ItemOf<ChartOption['yAxis']>
type Legend = ItemOf<ChartOption['legend']>
type Radar = ItemOf<ChartOption['radar']>
type Grid = ItemOf<ChartOption['grid']>
type VisualMap = ItemOf<ChartOption['visualMap']>

const TOOLTIP_LOOK = {
  confine: true,
  backgroundColor: 'var(--card)',
  borderColor: 'var(--border)',
  borderRadius: 8,
  padding: [8, 12],
  shadowColor: 'transparent',
  textStyle: { color: 'var(--foreground)', fontSize: 13, lineHeight: 20 },
  extraCssText: 'white-space: normal; max-width: min(320px, 100%)',
}

/** Along an axis, one tooltip shows what all series have at a place. */
const ALONG_AXIS = ['line', 'bar', 'boxplot']
const ON_AXES = [...ALONG_AXIS, 'scatter', 'heatmap', 'custom']

const tooltipFor = (tooltip: ChartOption['tooltip'], types: string[]) =>
  ({
    trigger: types.some((type) => ALONG_AXIS.includes(type)) ? 'axis' : 'item',
    axisPointer: { type: types.includes('bar') ? 'shadow' : 'line' },
    ...listOf(tooltip)[0],
    ...TOOLTIP_LOOK,
  }) as const

/** A source may leave axes out: then names stand below, amounts beside. */
const axesOf = ({ xAxis, yAxis }: ChartOption, types: string[]) => {
  if (!types.some((type) => ON_AXES.includes(type))) return [[], []] as const
  const isAlong = types.some((type) => ALONG_AXIS.includes(type))
  const hasNamesBelow = isAlong && !listOf(yAxis).some(hasNames)
  const below = hasNamesBelow ? { type: 'category' as const } : {}
  return [listOf<XAxis>(xAxis ?? below), listOf<YAxis>(yAxis ?? {})] as const
}

const SCALE = { itemWidth: 10, itemHeight: 120 }

/** Two legends would lie on each other, so they become one. */
const oneLegend = (legends: Legend[]): Legend[] => {
  const names = legends.flatMap(({ data = [] }) => data)
  return legends.slice(0, 1).map((legend) => ({
    ...legend,
    ...(names.length && { data: names }),
    zlevel: LAYER.legend,
    orient: 'horizontal',
    top: 0,
    left: 0,
  }))
}

const hasSteps = (visualMap: VisualMap) =>
  visualMap.type === 'piecewise' ||
  ['pieces', 'categories', 'splitNumber'].some((key) => key in visualMap)

/** A thin scale that names its ends; without them ECharts uses 0 and 200. */
const colorScale = (visualMap: VisualMap, top: number): VisualMap => {
  const { min = 0, max = 200, text = [`${max}`, `${min}`] } = visualMap
  return {
    ...visualMap,
    ...(!hasSteps(visualMap) && { ...SCALE, text }),
    zlevel: LAYER.scale,
    // Its handles would lie on the names of the ends.
    calculable: false,
    orient: 'horizontal',
    padding: 0,
    top,
    left: 0,
  }
}

const radarIn = (radar: Radar, { width, height }: Size, room: Room): Radar => {
  const middle = (room.top + height - room.bottom) / 2
  // Names stand on all sides, on one line or more.
  const beside = width / 3 - Math.max(room.left, room.right)
  const above = middle - room.top - 28
  const formatter = (name = '') => wrapWords(name, 12, width * 0.22)
  return {
    ...radar,
    axisName: { formatter, ...radar.axisName },
    center: [width / 2, middle],
    radius: Math.max(LEAST_RADIUS, Math.min(beside, above)),
  }
}

/** Several grids share the picture as the source places them. */
const gridsIn = (grids: Grid[], margins: Margins): Grid[] =>
  grids.map((grid) => ({
    ...margins,
    // With a size, ECharts prefers left and top over right and bottom.
    ...('width' in grid && 'right' in grid && { left: undefined }),
    ...('height' in grid && 'bottom' in grid && { top: undefined }),
    ...grid,
    ...(grids.length === 1 && margins),
    outerBoundsMode: 'same',
  }))

/** Both axes, for each look at the drawing. */
const axesFor = (option: ChartOption, types: string[]) => {
  const [xAxes, yAxes] = axesOf(option, types)
  const below = xAxes.map((axis) => horizontalAxis(axis))
  return (grid: Grid[], size: Size, room: Room) => ({
    xAxis: xAxes.map(({ gridIndex = 0 }, index) => {
      const { width } = helper.getLayoutRect({ ...grid[gridIndex] }, size)
      return below[index](width, room)
    }),
    yAxis: yAxes.map((axis, index) =>
      verticalAxis(
        axis,
        {
          isSecond: index > 0 && !axis.gridIndex,
          isAlone: yAxes.length === 1,
        },
        size,
        room
      )
    ),
  })
}

const marginsIn = (room: Room, { width }: Size): Margins => {
  const { top, right, bottom, left } = room
  return { top, right: Math.min(right, width / 3), bottom, left }
}

/** The source's data in DARE's look, given the room that its texts need. */
export const dareOption = (option: ChartOption, { width, height }: Size) => {
  const series = listOf(option.series)
  const types = series.map(({ type }) => `${type}`)
  const axesIn = axesFor(option, types)
  const tooltip = tooltipFor(option.tooltip, types)
  const legend = oneLegend(listOf(option.legend))
  const [scales, radars] = [listOf(option.visualMap), listOf(option.radar)]
  const nameDots = dotNames(width)
  const boxWidths = new Map<number, number>()

  return (room: Room): ChartOption => {
    const size = { width, height: fullHeight(height, room) }
    const { endLabels, scale } = room
    const margins = marginsIn(room, size)
    const frame = {
      ...size,
      margins,
      endLabels,
      isAlone: series.length === 1,
      pieCenters: pieCenters(series, width),
      nameDot: nameDots(),
      boxWidths,
    }
    const grid = gridsIn(listOf(option.grid ?? {}), margins)
    return {
      ...option,
      ...axesIn(grid, size, room),
      tooltip,
      legend,
      grid,
      visualMap: scales.map((each) => colorScale(each, scale)),
      radar: radars.map((each) => radarIn(each, size, room)),
      series: series.map((each) => placeSeries(each, frame)),
    }
  }
}
