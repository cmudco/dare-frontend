import { lazy, type ComponentType } from 'react'
import { Code2, FileText, Workflow, type LucideIcon } from 'lucide-react'
import ReloadNotice from '@/components/Artifacts/ReloadNotice'
import type { ViewProps } from './types'

interface ArtifactKind {
  label: string
  icon: LucideIcon
  /**
   * Loaded when one is opened. An iframe that is there at once would take the
   * focus of its dialog, and then Escape would not close it.
   */
  View: ComponentType<ViewProps>
}

/** What a research run can make, by the type that the server gives it. */
const KINDS: Partial<Record<string, ArtifactKind>> = {
  diagram: {
    label: 'Diagram',
    icon: Workflow,
    View: lazy(() => import('./DiagramView')),
  },
  svg: {
    label: 'SVG figure',
    icon: Workflow,
    View: lazy(() => import('./SvgView')),
  },
  html: {
    label: 'HTML page',
    icon: FileText,
    View: lazy(() => import('@/components/Artifacts/HtmlView')),
  },
  excalidraw: {
    label: 'Excalidraw scene',
    icon: Workflow,
    View: lazy(() => import('./ExcalidrawView')),
  },
  document: {
    label: 'Document',
    icon: Code2,
    View: lazy(() => import('./DocumentView')),
  },
  docx: {
    label: 'Word',
    icon: Code2,
    View: lazy(() => import('./WordView')),
  },
  pptx: {
    label: 'Slides',
    icon: Code2,
    View: lazy(() => import('./SlidesView')),
  },
  code: {
    label: 'Code',
    icon: Code2,
    View: lazy(() => import('./SourceView')),
  },
}

/** A type that the server has learned since this tab was opened. */
const NEWER_KIND: ArtifactKind = {
  label: 'New kind',
  icon: Code2,
  View: ReloadNotice,
}

export const kindOf = (type: string) => KINDS[type] ?? NEWER_KIND
