import { tell } from './messages'

let lastHeight = 0

const tellHeight = () => {
  const height = Math.ceil(document.body.getBoundingClientRect().height)
  if (height === lastHeight) return
  lastHeight = height
  tell({ type: 'dare:size', height })
}

const watchBody = () =>
  new ResizeObserver(tellHeight).observe(document.body, { box: 'border-box' })

/** Only a visual is as high as its content. The others fill their panel. */
export const watchHeight = () => {
  if (document.documentElement.dataset.kind !== 'visual') return
  document.addEventListener('DOMContentLoaded', watchBody)
}
