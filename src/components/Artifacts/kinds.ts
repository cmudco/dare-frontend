import { lazy, type ComponentType } from 'react'
import {
  AppWindow,
  ChartColumn,
  Code,
  FileCode2,
  FileText,
  FileType,
  GitBranch,
  Image,
  Presentation,
  Shapes,
  type LucideIcon,
} from 'lucide-react'
import {
  ArtifactKind,
  POWERPOINT_FILE,
  WORD_FILE,
  type FileFormat,
} from '@/utils/constants/artifact'
import { extensionFor, isTypeScript } from '@/utils/languages'
import type { FrameKind } from './frameProtocol'
import {
  CHART_DOWNLOADS,
  DIAGRAM_DOWNLOADS,
  PDF_DOWNLOADS,
  POWERPOINT_DOWNLOADS,
  WORD_DOWNLOADS,
} from './legacy/downloads'
import type { Download, ViewerProps } from './legacy/types'
import ReloadNotice from './ReloadNotice'

interface KindTraits {
  label: string
  icon: LucideIcon
  /** Said while a reply works on one that was picked. */
  making?: string
  /** What its source is written in, as a file ending, if a person can edit it. */
  source?: (language: string | null) => string
  /** Its source runs in the locked frame. */
  frame?: FrameKind
  /** The file that its frame sends. */
  file?: FileFormat
  /** Shows a kind that has no frame; loaded when one is opened. */
  Viewer?: ComponentType<ViewerProps>
  /** What a kind without a frame can be saved as, apart from its source. */
  downloads?: Download[]
  /** Finds the name that a code block of this kind gives itself. */
  name?: RegExp
}

const KINDS: Record<ArtifactKind, KindTraits> = {
  [ArtifactKind.VISUAL]: {
    label: 'Visual',
    icon: ChartColumn,
    making: 'Making a visual',
    source: () => 'js',
    frame: 'visual',
  },
  [ArtifactKind.PAGE]: {
    label: 'Page',
    icon: AppWindow,
    making: 'Making a page',
    source: () => 'html',
    frame: 'page',
  },
  [ArtifactKind.SLIDES]: {
    label: 'Slides',
    icon: Presentation,
    making: 'Making slides',
    frame: 'slides',
    file: POWERPOINT_FILE,
  },
  [ArtifactKind.DOCUMENT]: {
    label: 'Document',
    icon: FileText,
    making: 'Making a document',
    frame: 'document',
    file: WORD_FILE,
  },
  [ArtifactKind.MARKDOWN]: {
    label: 'Text',
    icon: FileText,
    source: () => 'md',
    Viewer: lazy(() => import('./legacy/MarkdownRenderer')),
  },
  [ArtifactKind.CODE]: {
    label: 'Code',
    icon: Code,
    source: extensionFor,
    Viewer: lazy(() => import('./legacy/CodeRenderer')),
  },
  [ArtifactKind.DIAGRAM]: {
    label: 'Diagram',
    icon: GitBranch,
    source: () => 'mmd',
    Viewer: lazy(() => import('./legacy/MermaidRenderer')),
    downloads: DIAGRAM_DOWNLOADS,
  },
  [ArtifactKind.CHART]: {
    label: 'Chart',
    icon: ChartColumn,
    source: () => 'json',
    Viewer: lazy(() => import('./legacy/ChartRenderer')),
    downloads: CHART_DOWNLOADS,
  },
  [ArtifactKind.REACT]: {
    label: 'React component',
    icon: FileCode2,
    source: (language) => (isTypeScript(language) ? 'tsx' : 'jsx'),
    Viewer: lazy(() => import('./legacy/ReactRenderer')),
    name: /export\s+default\s+function\s+([A-Za-z_]\w*)/,
  },
  [ArtifactKind.DOCX]: {
    label: 'Word',
    icon: FileText,
    Viewer: lazy(() => import('./legacy/DocxRenderer')),
    downloads: WORD_DOWNLOADS,
  },
  [ArtifactKind.PPTX]: {
    label: 'PowerPoint',
    icon: Presentation,
    Viewer: lazy(() => import('./legacy/PptxRenderer')),
    downloads: POWERPOINT_DOWNLOADS,
  },
  [ArtifactKind.PDF]: {
    label: 'PDF',
    icon: FileType,
    Viewer: lazy(() => import('./legacy/PdfRenderer')),
    downloads: PDF_DOWNLOADS,
  },
  [ArtifactKind.HTML]: {
    label: 'HTML page',
    icon: AppWindow,
    source: () => 'html',
    Viewer: lazy(() => import('./legacy/HtmlRenderer')),
    name: /<title>\s*([^<]{1,80}?)\s*<\/title>/i,
  },
  [ArtifactKind.SVG]: {
    label: 'SVG figure',
    icon: Image,
    source: () => 'svg',
    Viewer: lazy(() => import('./legacy/SvgRenderer')),
  },
  [ArtifactKind.EXCALIDRAW]: {
    label: 'Excalidraw scene',
    icon: GitBranch,
    Viewer: lazy(() => import('./legacy/ExcalidrawRenderer')),
  },
}

/** A kind that the server has learned since this tab was opened. */
const NEWER_KIND: KindTraits = {
  label: 'New kind',
  icon: Shapes,
  Viewer: ReloadNotice,
}

/** Of an artifact's kind, or of a skill: each is named after what it makes. */
export const traitsOf = (kind: string): KindTraits =>
  (KINDS as Partial<Record<string, KindTraits>>)[kind] ?? NEWER_KIND
