import { drawingFunction, type SectionText } from '../core/section'
import { draw, repaint } from './chart'
import { checkLines, checkOption } from './check'
import { listOf, type ChartOption, type ItemOf } from './echarts'
import { linesOption, type LinesOptions } from './lines'

type Title = ItemOf<ChartOption['title']>

interface ChartOptions extends SectionText {
  height?: number
  /** Colors are words, such as 'strong' or 'c2'. */
  option: Omit<ChartOption, 'title'> & { title?: string | Title | Title[] }
}

/** A title that stands inside the option is the title of the drawing. */
const textOf = ({ title, note, option }: ChartOptions): SectionText => {
  const [own] = listOf(option?.title)
  const { text, subtext } = typeof own === 'object' ? own : { text: own }
  return { title: title ?? text, note: note ?? subtext }
}

const chart = drawingFunction(
  (place, { height = 320, option }: ChartOptions) => {
    const drawn = { ...option, title: undefined }
    checkOption(option && drawn)
    return draw(place, height, () => drawn)
  },
  textOf
)

const lines = drawingFunction((place, options: LinesOptions) => {
  checkLines(options)
  return draw(place, options.height ?? 280, (width, measure) =>
    linesOption(options, width, measure(linesOption(options, width)))
  )
})

declare global {
  interface Window {
    chart: typeof chart
    lines: typeof lines
  }
}

window.chart = chart
window.lines = lines
window.dareFrame.onTheme(repaint)
