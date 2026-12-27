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
  type LucideIcon,
} from 'lucide-react'
import { ArtifactKind } from '@/utils/constants/artifact'
import type { FrameKind } from './frameProtocol'

interface KindTraits {
  label: string
  icon: LucideIcon
  /** Its source is code that runs in the locked frame. */
  frame?: FrameKind
}

export const KINDS: Record<ArtifactKind, KindTraits> = {
  [ArtifactKind.VISUAL]: {
    label: 'Visual',
    icon: ChartColumn,
    frame: 'visual',
  },
  [ArtifactKind.PAGE]: { label: 'Page', icon: AppWindow, frame: 'page' },
  [ArtifactKind.SLIDES]: {
    label: 'Slides',
    icon: Presentation,
    frame: 'slides',
  },
  [ArtifactKind.DOCUMENT]: {
    label: 'Document',
    icon: FileText,
    frame: 'document',
  },
  [ArtifactKind.MARKDOWN]: { label: 'Text', icon: FileText },
  [ArtifactKind.CODE]: { label: 'Code', icon: Code },
  [ArtifactKind.DIAGRAM]: { label: 'Diagram', icon: GitBranch },
  [ArtifactKind.CHART]: { label: 'Chart', icon: ChartColumn },
  [ArtifactKind.REACT]: { label: 'React component', icon: FileCode2 },
  [ArtifactKind.DOCX]: { label: 'Word', icon: FileText },
  [ArtifactKind.PPTX]: { label: 'PowerPoint', icon: Presentation },
  [ArtifactKind.PDF]: { label: 'PDF', icon: FileType },
  [ArtifactKind.HTML]: { label: 'HTML page', icon: AppWindow },
  [ArtifactKind.SVG]: { label: 'SVG image', icon: Image },
  [ArtifactKind.EXCALIDRAW]: { label: 'Excalidraw scene', icon: GitBranch },
}
