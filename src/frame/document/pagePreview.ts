import { parseAsync, renderDocument } from 'docx-preview'
import { drawTabs, markTabs } from './tabs'

const OFFICE_FONT = /font-family: ?['"]?(Calibri|Aptos|Segoe UI)[^;]*/g

const withFallback = (css: string | null) =>
  (css ?? '').replace(OFFICE_FONT, '$&, sans-serif')

/** Without Office on the device, its fonts would turn into Times. */
const addFallbackFont = (pages: HTMLElement) => {
  for (const sheet of pages.querySelectorAll('style')) {
    sheet.textContent = withFallback(sheet.textContent)
  }
  for (const run of pages.querySelectorAll('[style*="font-family"]')) {
    run.setAttribute('style', withFallback(run.getAttribute('style')))
  }
}

const EDGES = ['top', 'right', 'bottom', 'left'].map((side) => `border-${side}`)

const lookOfBox = (paragraph: Element) => {
  const style = getComputedStyle(paragraph)
  return [...EDGES, 'margin-left', 'margin-right']
    .map((name) => style.getPropertyValue(name))
    .join()
}

const hasBorder = (paragraph: Element) =>
  getComputedStyle(paragraph).borderStyle !== 'none'

/** Word draws neighbors with the same borders and indents as one box. */
const joinBorders = (pages: HTMLElement) => {
  const pairs = [...pages.querySelectorAll<HTMLElement>('p + p')]
    .filter(hasBorder)
    .map((below) => [below.previousElementSibling as HTMLElement, below])
    .filter(([above, below]) => lookOfBox(above) === lookOfBox(below))
  for (const [above, below] of pairs) {
    const [{ top }, next] = [above, below].map((each) =>
      each.getBoundingClientRect()
    )
    // The space between them belongs to the box.
    above.style.minHeight = `${next.top - top}px`
    above.style.marginBottom = '0'
    above.style.borderBottom = 'none'
    below.style.marginTop = '0'
    below.style.borderTop = 'none'
  }
}

export const showPages = async (bytes: ArrayBuffer, place: HTMLElement) => {
  const file = await parseAsync(bytes)
  const paragraphs = markTabs(file.documentPart.body)
  place.append(...(await renderDocument(file)))
  addFallbackFont(place)
  joinBorders(place)
  drawTabs(place, paragraphs)
}
