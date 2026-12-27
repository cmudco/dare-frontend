import { element } from '../core/element'
import { onceFontIsLoaded } from '../core/font'
import { themeColors, type Colors } from './colors'
import { init, listOf, type ChartOption, type EChartsType } from './echarts'
import { dareOption } from './option'
import { paint } from './paint'
import { findRoom } from './room'
import { chartTheme } from './theme'

/** An option may differ between a phone and a wide page. */
type OptionFor = (width: number) => ChartOption

interface Drawing {
  canvas: HTMLElement
  chart: EChartsType
  optionFor: OptionFor
  /** What the picture was drawn from. */
  drawn?: { optionFor: OptionFor; colors: Colors }
}

const drawings = new Map<HTMLElement, Drawing>()
let colors: Colors | undefined

/** What a person has switched off in the legend stays off. */
const keepSelection = (option: ChartOption, chart: EChartsType) => {
  // ECharts returns its option without the type.
  const [shown] = listOf((chart.getOption() as ChartOption).legend)
  const legend = listOf(option.legend).map((each) => ({
    ...each,
    selected: shown?.selected,
  }))
  return { ...option, legend }
}

/** Draws if the option, the theme or the width is another than before. */
const update = (drawing: Drawing) => {
  const { canvas, chart, optionFor, drawn } = drawing
  const size = { width: canvas.clientWidth, height: canvas.clientHeight }
  colors ??= themeColors()
  const isNew = optionFor !== drawn?.optionFor
  const hasTheme = colors === drawn?.colors
  const isCurrent = !isNew && hasTheme && size.width === chart.getWidth()
  // Hidden, it has no width; the observer tells when it shows again.
  if (isCurrent || !size.width) return
  drawing.drawn = { optionFor, colors }

  const theme = chartTheme(colors)
  const painted = paint(optionFor(size.width), colors)
  const option = isNew ? painted : keepSelection(painted, chart)
  const optionWith = dareOption(option, size)
  const room = findRoom(optionWith, theme, size)
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches
  chart.resize()
  if (!hasTheme) {
    // ECharts takes a theme only once it has an option.
    chart.setOption({}, true)
    chart.setTheme(theme)
  }
  chart.setOption({ ...optionWith(room), animation: isNew && !isCalm }, true)
}

const refresh = (drawing: Drawing) => onceFontIsLoaded(() => update(drawing))

const startDrawing = (place: HTMLElement): Drawing => {
  const canvas = element('div')
  // Else the width of the drawing would keep its column from shrinking.
  canvas.style.contain = 'inline-size'
  place.replaceChildren(canvas)
  const chart = init(canvas, null, { renderer: 'svg' })
  const drawing = { canvas, chart, optionFor: () => ({}) }
  const release = () => {
    observer.disconnect()
    chart.dispose()
    drawings.delete(place)
  }
  const observer = new ResizeObserver(() => {
    try {
      if (canvas.isConnected) refresh(drawing)
      else release()
    } catch (error) {
      // Thrown here, it would reach the page only as "Script error."
      window.dareFrame.fail(error)
    }
  })
  observer.observe(canvas)
  drawings.set(place, drawing)
  return drawing
}

export const draw = (
  place: HTMLElement,
  height: number,
  optionFor: OptionFor
): Pick<EChartsType, 'on' | 'off'> => {
  const drawing = drawings.get(place) ?? startDrawing(place)
  const { canvas, chart } = drawing
  drawing.optionFor = optionFor
  chart.off()
  canvas.style.height = `${height}px`
  // bars() may have drawn here since.
  if (!place.contains(canvas)) place.replaceChildren(canvas)
  // A height that the page gave its element would cut or stretch the drawing.
  place.style.height = 'auto'
  refresh(drawing)
  return { on: chart.on.bind(chart), off: chart.off.bind(chart) }
}

export const repaint = () => {
  colors = undefined
  drawings.forEach(refresh)
}
