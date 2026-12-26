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
import { isProblem } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'

// The page a piece of news leads to says what it is about.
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
  news: Pick<Notification, 'actionUrl' | 'actionLabel' | 'category'> | undefined
  className?: string
}

/** What a card is about; red when something went wrong. */
export const TopicIcon = ({ news, className }: TopicIconProps) => {
  const Icon =
    TOPICS.find(([prefix]) => news?.actionUrl?.startsWith(prefix))?.[1] ?? Bell
  return (
    <Icon
      className={cn(
        'h-7 w-7 shrink-0 fill-current/15 stroke-[1.6]',
        news && isProblem(news) && 'text-dare',
        className
      )}
      aria-hidden
    />
  )
}
