import { element } from '../core/element'
import { onceFontIsLoaded } from '../core/font'
import { drawingFunction } from '../core/section'
import { addDetails } from './details'
import { createDrawing, measure, show, type Drawing } from './drawing'
import flowCss from './flow.css?inline'
import { readGraph, type Graph } from './graph'
import { layOut } from './layout'
import type { FlowOptions } from './types'

/** Draws in place of what was there, and again whenever the width changes. */
const keepDrawn = (drawing: Drawing, graph: Graph) => {
  let width = 0
  const draw = async () => {
    const measures = measure(drawing)
    const layout = await layOut(graph, measures)
    // Drawn for a width that is gone, or measured while it was hidden.
    if (measures.room === width) show(drawing, layout, width)
  }
  const followWidth = () => {
    if (drawing.root.clientWidth === width) return
    width = drawing.root.clientWidth
    if (width) window.dareFrame.waitFor(draw())
  }
  followWidth()
  new ResizeObserver(followWidth).observe(drawing.root)
}

const flow = drawingFunction((place, options: FlowOptions) => {
  const graph = readGraph(options)
  const drawing = createDrawing(options.nodes, graph)
  if (options.nodes.some(({ detail }) => detail)) {
    const chosen = place.querySelector<HTMLElement>('.box[aria-pressed=true]')
    addDetails(drawing, options, graph.edges, chosen?.dataset.id)
  }
  place.append(drawing.root)
  onceFontIsLoaded(() => keepDrawn(drawing, graph))
})

declare global {
  interface Window {
    flow: typeof flow
  }
}

document.head.append(element('style', { textContent: flowCss }))
window.flow = flow
