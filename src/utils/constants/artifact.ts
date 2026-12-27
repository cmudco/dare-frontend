/** What an artifact is: decides how it is shown and downloaded. */
export enum ArtifactKind {
  VISUAL = 'visual',
  PAGE = 'page',
  SLIDES = 'slides',
  DOCUMENT = 'document',

  // Made before the four above; they keep opening.
  MARKDOWN = 'markdown',
  CODE = 'code',
  DIAGRAM = 'diagram',
  CHART = 'chart',
  REACT = 'react',
  DOCX = 'docx',
  PPTX = 'pptx',
  PDF = 'pdf',
  HTML = 'html',
  SVG = 'svg',

  /** Only research mode makes these. */
  EXCALIDRAW = 'excalidraw',
}

/** Code blocks of a reply that are something to look at. */
export const FENCE_KINDS: Record<string, ArtifactKind> = {
  jsx: ArtifactKind.REACT,
  tsx: ArtifactKind.REACT,
  html: ArtifactKind.HTML,
  svg: ArtifactKind.SVG,
}

/** From here on, Tailwind's `lg`, the panel has a place of its own. */
export const PANEL_FITS_BESIDE = '(min-width: 1024px)'

export interface FileFormat {
  extension: string
  mimeType: string
}

const OFFICE_TYPES = 'application/vnd.openxmlformats-officedocument'

export const WORD_FILE: FileFormat = {
  extension: 'docx',
  mimeType: `${OFFICE_TYPES}.wordprocessingml.document`,
}

export const POWERPOINT_FILE: FileFormat = {
  extension: 'pptx',
  mimeType: `${OFFICE_TYPES}.presentationml.presentation`,
}
