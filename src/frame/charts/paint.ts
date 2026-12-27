import type { Colors } from './colors'
import { listOf, type ChartOption } from './echarts'

type Words = Map<unknown, string>

const COLOR_KEY = /^(fill|stroke)$|color$/i

const isPlainObject = (value: unknown): value is object =>
  Object.prototype.toString.call(value) === '[object Object]'

const read = (item: unknown, key: string): unknown =>
  isPlainObject(item) ? Reflect.get(item, key) : undefined

/** Only under a color key is a word a color; elsewhere it is data. */
const paintUnder = (
  key: string,
  value: unknown,
  words: Words,
  labelWords = words
): unknown => {
  const paint = (name: string, item: unknown) =>
    paintUnder(name, item, name === 'label' ? labelWords : words, labelWords)
  // The rows of a dataset may have a column named color.
  if (key === 'source') return value
  if (typeof value === 'string') {
    return COLOR_KEY.test(key) ? (words.get(value) ?? value) : value
  }
  if (typeof value === 'function') {
    return (...given: unknown[]) => paint(key, value(...given))
  }
  if (Array.isArray(value)) return value.map((item) => paint(key, item))
  if (!isPlainObject(value)) return value
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [name, paint(name, item)])
  )
}

/** The legend knows nothing of points, so it gets the color they all have. */
const legendColor = (series: unknown) => {
  const [first, ...others] = listOf(read(series, 'data')).map((point) =>
    read(read(point, 'itemStyle'), 'color')
  )
  return first && others.every(Boolean) ? { color: [first] } : {}
}

const NODE_COLORS = ['c1', 'c2', 'c3', 'c4', 'c5', 'muted']

/** ECharts would mix the colors of a sankey's nodes by their size. */
const nodeColors = (series: unknown) => {
  const isColored = read(series, 'levels') ?? read(series, 'color')
  if (read(series, 'type') !== 'sankey' || isColored) return {}
  const nodes = listOf(read(series, 'data') ?? read(series, 'nodes'))
  const data = nodes.map((node, index) => ({
    ...Object(node),
    itemStyle: {
      color: NODE_COLORS[index % NODE_COLORS.length],
      ...Object(read(series, 'itemStyle')),
      ...Object(read(node, 'itemStyle')),
    },
  }))
  return { data }
}

/** Replaces the color words of an option, also in what its functions return. */
export const paint = (option: ChartOption, { mutedBar, ...colors }: Colors) => {
  const words: Words = new Map(Object.entries(colors))
  const barWords = new Map(words).set('muted', mutedBar)
  const { series, color, ...others } = option
  const isBar = listOf(series).map(({ type }) => type === 'bar')
  const paletteWords = isBar.every(Boolean) ? barWords : words
  const painted = listOf(series).map((each, index) => {
    const colored = { ...legendColor(each), ...each, ...nodeColors(each) }
    return paintUnder('', colored, isBar[index] ? barWords : words, words)
  })
  // The shape stays the same, which the compiler cannot see.
  return {
    ...Object(paintUnder('', others, words)),
    ...(color && { color: paintUnder('color', color, paletteWords) }),
    series: painted,
  } as ChartOption
}
