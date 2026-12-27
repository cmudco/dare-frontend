import type { ArtifactSource, LoadedArtifact } from '@/redux/types/artifact'

export interface ViewerProps {
  artifact: ArtifactSource
}

/** A file that a version can be saved as. */
export interface Download {
  label: string
  extension: string
  /** The server makes it, for nobody but the owner. */
  isForOwner?: boolean
  make: (artifact: LoadedArtifact) => Promise<Blob>
}

export interface DocxHeadingBlock {
  type: 'heading'
  level: 1 | 2 | 3 | 4
  text: string
}

interface DocxParagraphBlock {
  type: 'paragraph'
  text: string
  alignment?: 'left' | 'center' | 'right'
}

interface DocxListBlock {
  type: 'list'
  ordered?: boolean
  items: string[]
}

interface DocxTableBlock {
  type: 'table'
  headers: string[]
  rows: string[][]
}

interface DocxBlockquoteBlock {
  type: 'blockquote'
  text: string
}

interface DocxCodeBlock {
  type: 'code'
  text: string
}

export type DocxBlock =
  | DocxHeadingBlock
  | DocxParagraphBlock
  | DocxListBlock
  | DocxTableBlock
  | DocxBlockquoteBlock
  | DocxCodeBlock

/** The content of an old Word artifact. */
export interface DocxDocumentConfig {
  title: string
  blocks: DocxBlock[]
}

type PptxSlideLayout =
  | 'title'
  | 'section'
  | 'bullets'
  | 'twoColumn'
  | 'table'
  | 'quote'
  | 'summary'

export interface PptxTheme {
  primaryColor?: string
  accentColor?: string
  backgroundColor?: string
  textColor?: string
  mutedTextColor?: string
  fontFamily?: string
}

export interface PptxSlideConfig {
  layout: PptxSlideLayout
  title?: string
  subtitle?: string
  body?: string
  bullets?: string[]
  leftTitle?: string
  leftBullets?: string[]
  rightTitle?: string
  rightBullets?: string[]
  headers?: string[]
  rows?: string[][]
  quote?: string
  attribution?: string
  speakerNotes?: string
}

/** The content of an old PowerPoint artifact. */
export interface PptxPresentationConfig {
  title: string
  subtitle?: string
  theme?: PptxTheme
  slides: PptxSlideConfig[]
}
