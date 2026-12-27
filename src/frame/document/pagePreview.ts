import { renderAsync } from 'docx-preview'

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

export const showPages = async (bytes: ArrayBuffer, place: HTMLElement) => {
  await renderAsync(bytes, place)
  addFallbackFont(place)
}
