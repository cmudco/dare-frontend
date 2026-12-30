/** What an artifact is: decides how it is shown and downloaded. */
export enum ArtifactKind {
  VISUAL = 'visual',
  PAGE = 'page',
  SLIDES = 'slides',
  DOCUMENT = 'document',

  // Code blocks of a reply that a person opened.
  CODE = 'code',
  HTML = 'html',

  /** The file that a connected tool made. */
  PDF = 'pdf',
}

/** Code blocks that are shown as a page: an SVG is valid HTML. */
export const HTML_LANGUAGES = ['html', 'svg']

/** The name that such a block gives itself. */
export const HTML_TITLE = /<title>\s*([^<]{1,80}?)\s*<\/title>/i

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
