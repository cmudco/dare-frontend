import { lazy, type ComponentType } from 'react'
import {
  AppWindow,
  ChartColumn,
  Code,
  FileText,
  FileType,
  Presentation,
  Shapes,
  type LucideIcon,
} from 'lucide-react'
import type { LoadedArtifact } from '@/redux/types/artifact'
import {
  ArtifactKind,
  POWERPOINT_FILE,
  WORD_FILE,
  type FileFormat,
} from '@/utils/constants/artifact'
import { extensionFor } from '@/utils/languages'
import type { FrameKind } from './frameProtocol'
import ReloadNotice from './ReloadNotice'

interface ViewProps {
  artifact: LoadedArtifact
  /** Where the panel has its buttons. */
  actions: HTMLElement
}

/** By the locked frame, which may send a file, or by a view, loaded when needed. */
type Shown =
  | { frame: FrameKind; file?: FileFormat; View?: undefined }
  | { frame?: undefined; file?: undefined; View: ComponentType<ViewProps> }

type KindTraits = Shown & {
  label: string
  icon: LucideIcon
  /** Said while a reply works on one that was picked. */
  making?: string
  /** What its source is written in, as a file ending, if a person can edit it. */
  source?: (language: string | null) => string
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
  [ArtifactKind.CODE]: {
    label: 'Code',
    icon: Code,
    source: extensionFor,
    View: lazy(() => import('./CodeView')),
  },
  [ArtifactKind.HTML]: {
    label: 'HTML page',
    icon: AppWindow,
    source: extensionFor,
    View: lazy(() => import('./HtmlView')),
  },
  [ArtifactKind.PDF]: {
    label: 'PDF',
    icon: FileType,
    View: lazy(() => import('./PdfView')),
  },
}

/** A kind that the server has learned since this tab was opened. */
const NEWER_KIND: KindTraits = {
  label: 'New kind',
  icon: Shapes,
  View: ReloadNotice,
}

/** Of an artifact's kind, or of a skill: each is named after what it makes. */
export const traitsOf = (kind: string): KindTraits =>
  (KINDS as Partial<Record<string, KindTraits>>)[kind] ?? NEWER_KIND
