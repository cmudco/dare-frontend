import type { DocxDocumentConfig } from '@/redux/types/dareToolResults'
import { ArtifactKind } from '@/utils/constants/artifact'
import { generateDocxHtml, generateDocxPlainText } from './docxGeneration'

export async function copyArtifactContent(kind: ArtifactKind, content: string) {
  if (kind !== ArtifactKind.DOCX) {
    await navigator.clipboard.writeText(content)
    return
  }

  const config = JSON.parse(content) as DocxDocumentConfig
  const plainText = generateDocxPlainText(config)
  const html = generateDocxHtml(config)
  const canWriteRichClipboard =
    typeof window !== 'undefined' &&
    typeof window.ClipboardItem !== 'undefined' &&
    typeof navigator.clipboard.write === 'function'

  if (canWriteRichClipboard) {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      }),
    ])
  } else {
    await navigator.clipboard.writeText(plainText)
  }
}
