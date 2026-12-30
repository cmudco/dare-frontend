import {
  buildPresentation,
  parseZip,
  renderSlide,
  type PresentationData,
  type SlideData,
} from '@aiden0z/pptx-renderer'
import type { EChartsType } from 'echarts/core'
import { correctChart, readableChart } from './chartPreview'

const showSlide = async (
  slide: SlideData,
  presentation: PresentationData,
  place: HTMLElement
) => {
  const chartInstances = new Set<EChartsType>()
  const { element, ready } = renderSlide(presentation, slide, {
    chartInstances,
  })
  place.append(element)
  await ready
  // The last children of a drawn slide are its nodes, in their order.
  const boxes = [...element.children].slice(-slide.nodes.length)
  for (const drawn of chartInstances) {
    const index = boxes.findIndex((box) => box.contains(drawn.getDom()))
    const node = slide.nodes[index]
    const chart =
      node.nodeType === 'chart' &&
      presentation.charts.get(node.chartPath)?.element
    if (chart) correctChart(drawn, chart)
  }
}

export const showSlides = async (bytes: ArrayBuffer, place: HTMLElement) => {
  const files = await parseZip(bytes)
  files.charts.forEach((xml, path) =>
    files.charts.set(path, readableChart(xml))
  )
  const presentation = buildPresentation(files)
  await Promise.all(
    presentation.slides.map((slide) => showSlide(slide, presentation, place))
  )
}
