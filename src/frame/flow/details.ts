import { element } from '../core/element'
import type { Drawing } from './drawing'
import type { Graph } from './graph'
import type { FlowOptions } from './types'

const HINT = 'Select a box to read more.'

/** Shows the detail of the chosen box below the drawing. */
export const addDetails = (
  { stage, boxes, arrows, labels }: Drawing,
  { nodes, hint = HINT }: FlowOptions,
  edges: Graph['edges'],
  chosenId?: string
) => {
  const text = element('p', { className: 'detail', ariaLive: 'polite' })
  let chosen = -1
  const choose = (box: number) => {
    chosen = box === chosen ? -1 : box
    nodes.forEach(({ detail }, index) => {
      if (detail) boxes[index].ariaPressed = String(index === chosen)
    })
    edges.forEach(({ from, to }, index) => {
      const isDim = chosen >= 0 && ![from, to].includes(chosen)
      arrows[index].classList.toggle('dim', isDim)
      labels[index].classList.toggle('dim', isDim)
    })
    const { title, detail } = nodes[chosen] ?? {}
    text.textContent = detail ?? hint
    if (title) text.prepend(element('b', { textContent: title }), ' ')
  }
  nodes.forEach(({ detail }, box) => {
    if (detail) boxes[box].onclick = () => choose(box)
  })
  choose(nodes.findIndex(({ id, detail }) => detail && id === chosenId))
  stage.after(text)
}
