import type { ArtifactSource } from '@/redux/types/artifact'
import { extensionFor, isTypeScript } from '@/utils/artifactEditing'
import { ArtifactKind } from '@/utils/constants/artifact'
import { ArtifactDownloadFormat } from '@/utils/constants/artifactDownloads'
import type { DownloadOption } from './types'

const PPTX = {
  format: ArtifactDownloadFormat.PPTX,
  label: 'PowerPoint (.pptx)',
}
const PDF = { format: ArtifactDownloadFormat.PDF, label: 'PDF (.pdf)' }
const PNG = { format: ArtifactDownloadFormat.PNG, label: 'PNG (.png)' }
const JPEG = { format: ArtifactDownloadFormat.JPEG, label: 'JPEG (.jpg)' }
const SVG = { format: ArtifactDownloadFormat.SVG, label: 'SVG (.svg)' }

const DOWNLOAD_OPTIONS: Partial<Record<ArtifactKind, DownloadOption[]>> = {
  [ArtifactKind.PPTX]: [PPTX, PDF],
  [ArtifactKind.DOCX]: [
    { format: ArtifactDownloadFormat.DOCX, label: 'Word Document (.docx)' },
    PDF,
  ],
  [ArtifactKind.PDF]: [PDF],
  [ArtifactKind.DIAGRAM]: [
    SVG,
    PPTX,
    PNG,
    JPEG,
    PDF,
    { format: ArtifactDownloadFormat.MMD, label: 'Mermaid Source (.mmd)' },
  ],
  [ArtifactKind.CHART]: [
    PPTX,
    PNG,
    JPEG,
    SVG,
    PDF,
    { format: ArtifactDownloadFormat.CHART_JSON, label: 'Chart Data (.json)' },
  ],
  [ArtifactKind.REACT]: [
    { format: ArtifactDownloadFormat.JSX, label: 'React Source (.jsx)' },
  ],
  [ArtifactKind.CODE]: [
    { format: ArtifactDownloadFormat.TXT, label: 'Source file' },
  ],
  [ArtifactKind.HTML]: [
    { format: ArtifactDownloadFormat.HTML, label: 'HTML (.html)' },
  ],
  [ArtifactKind.SVG]: [SVG],
  [ArtifactKind.MARKDOWN]: [
    { format: ArtifactDownloadFormat.MD, label: 'Markdown (.md)' },
  ],
}

export const getDownloadOptions = (kind: ArtifactKind): DownloadOption[] =>
  DOWNLOAD_OPTIONS[kind] ?? []

export function getFormatLabel(format: ArtifactDownloadFormat) {
  switch (format) {
    case ArtifactDownloadFormat.JPEG:
      return 'JPEG'
    case ArtifactDownloadFormat.PNG:
      return 'PNG'
    case ArtifactDownloadFormat.SVG:
      return 'SVG'
    case ArtifactDownloadFormat.PDF:
      return 'PDF'
    case ArtifactDownloadFormat.CHART_JSON:
      return 'JSON'
    case ArtifactDownloadFormat.MMD:
      return 'Mermaid source'
    default:
      return format.toUpperCase()
  }
}

const SOURCE_MIME_TYPES: Partial<Record<ArtifactKind, string>> = {
  [ArtifactKind.REACT]: 'text/jsx',
  [ArtifactKind.MARKDOWN]: 'text/markdown',
  [ArtifactKind.HTML]: 'text/html',
  [ArtifactKind.SVG]: 'image/svg+xml',
}

const SOURCE_EXTENSIONS: Partial<
  Record<ArtifactKind, (language: string | null) => string | null>
> = {
  [ArtifactKind.REACT]: (language) => (isTypeScript(language) ? 'tsx' : 'jsx'),
  [ArtifactKind.CODE]: extensionFor,
  [ArtifactKind.MARKDOWN]: () => 'md',
}

/** The source as a file of its own type, such as `.py` or `.tsx`. */
export const sourceFile = ({ kind, language, content }: ArtifactSource) => ({
  blob: new Blob([content], {
    type: `${SOURCE_MIME_TYPES[kind] ?? 'text/plain'};charset=utf-8`,
  }),
  extension: SOURCE_EXTENSIONS[kind]?.(language) ?? kind,
})
