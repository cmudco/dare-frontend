import { element } from '../core/element'
import officeCss from './office.css?inline'

type ShowPreview = (bytes: ArrayBuffer, place: HTMLElement) => Promise<void>

document.head.append(element('style', { textContent: officeCss }))

/** Slides and pages have a width of their own, so a narrow panel zooms out. */
const fitPanel = (preview: HTMLElement) => {
  const fit = () => {
    preview.style.zoom = '1'
    const share = document.body.clientWidth / preview.offsetWidth
    preview.style.zoom = String(Math.min(1, share))
  }
  // The observer starts a frame later, when the preview already shows.
  fit()
  new ResizeObserver(fit).observe(document.body)
}

const finish = async (preview: HTMLElement, drawing: Promise<void>) => {
  try {
    await drawing
    // The frame cannot open a link; it would lose the preview to an error page.
    preview.querySelectorAll('a').forEach((a) => a.removeAttribute('href'))
    fitPanel(preview)
  } catch (error) {
    console.error(error)
    preview.textContent = 'Preview not available. The download is complete.'
  }
  preview.ariaBusy = 'false'
}

/** Only a picture waits for the preview: it can fail, or take long. */
export const handOver = (bytes: ArrayBuffer, show: ShowPreview) => {
  window.dareFrame.tell({ type: 'dare:file', bytes })
  const preview = element('main', { ariaBusy: 'true' })
  document.body.append(preview)
  window.dareFrame.preview = finish(preview, show(bytes, preview))
}
