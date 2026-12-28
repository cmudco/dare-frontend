import {
  Bell,
  Bot,
  Brain,
  CreditCard,
  FileClock,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  MessageSquare,
  NotebookPen,
  PencilLine,
  Plug,
  Search,
  Send,
  Share2,
  Tag,
  Trash2,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { ProposalActionType } from '@/utils/constants/assistant'

// The page that news leads to says what it is about.
const PAGE_ICONS: [prefix: string, Icon: LucideIcon][] = [
  ['/files', FileText],
  ['/workflows', Workflow],
  ['/knowledge-graphs', Share2],
  ['/conversation', MessageSquare],
  ['/settings/integrations', Plug],
  ['/billing', CreditCard],
  ['/group-wallet', Users],
  ['/templates', Bot],
  ['/projects', FolderOpen],
]

export const iconOfPage = (path: string | null | undefined) =>
  PAGE_ICONS.find(([prefix]) => path?.startsWith(prefix))?.[1] ?? Bell

// The areas of the backend's action catalog.
const AREA_ICONS: Record<string, LucideIcon> = {
  Chats: MessageSquare,
  Files: FileText,
  'Knowledge graphs': Share2,
  Projects: FolderOpen,
  Prompts: NotebookPen,
  Agents: Bot,
  Workflows: Workflow,
  Memory: Brain,
  Sharing: Send,
}

export const iconOfArea = (area: string) => AREA_ICONS[area] ?? PencilLine

export const PROPOSAL_ICONS: Record<ProposalActionType, LucideIcon> = {
  [ProposalActionType.ADD_TO_FOLDER]: Folder,
  [ProposalActionType.REMOVE_FROM_FOLDER]: Folder,
  [ProposalActionType.ADD_TAG]: Tag,
  [ProposalActionType.REMOVE_TAG]: Tag,
  [ProposalActionType.DELETE_FILES]: Trash2,
  [ProposalActionType.CREATE_PROJECT]: FolderPlus,
  [ProposalActionType.ADD_TO_PROJECT]: FolderOpen,
  [ProposalActionType.REMOVE_FROM_PROJECT]: FolderOpen,
  [ProposalActionType.DELETE_PROJECT]: Trash2,
  [ProposalActionType.DELETE_CONVERSATIONS]: Trash2,
  [ProposalActionType.ADD_GRAPH_TO_CHATS]: Share2,
  [ProposalActionType.REMOVE_GRAPH_FROM_CHATS]: Share2,
  [ProposalActionType.SEARCH_FILES_IN_CHATS]: Search,
  [ProposalActionType.REPROCESS_FILES]: FileClock,
  [ProposalActionType.CREATE_AGENT]: Bot,
  [ProposalActionType.RUN_ACTION]: PencilLine,
}
