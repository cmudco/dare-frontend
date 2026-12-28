import {
  Bell,
  Bot,
  CreditCard,
  FileText,
  FolderOpen,
  MessageSquare,
  Plug,
  Share2,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { cardIconClass } from './CardFace'

// The page a card leads to says what it is about.
const TOPICS: [prefix: string, Icon: LucideIcon][] = [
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

interface TopicIconProps {
  path: string | null | undefined
  isProblem?: boolean
  className?: string
}

/** What a card is about; red when something went wrong. */
export const TopicIcon = ({
  path,
  isProblem = false,
  className,
}: TopicIconProps) => {
  const Icon = TOPICS.find(([prefix]) => path?.startsWith(prefix))?.[1] ?? Bell
  return (
    <Icon
      className={cn(cardIconClass, isProblem && 'text-dare', className)}
      aria-hidden
    />
  )
}
