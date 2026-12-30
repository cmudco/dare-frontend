import {
  FileText,
  Folder,
  Image,
  Library,
  Network,
  type LucideIcon,
} from 'lucide-react'
import type { SourceKind } from './types'

const ICONS: Record<SourceKind, LucideIcon> = {
  file: FileText,
  folder: Folder,
  library: Library,
  graph: Network,
  media: Image,
}

const SourceIcon = ({ kind }: { kind: SourceKind }) => {
  const Icon = ICONS[kind]
  return <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
}

export default SourceIcon
