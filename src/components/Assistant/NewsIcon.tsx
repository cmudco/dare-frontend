import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  NotificationCategory,
  type Notification,
} from '@/redux/types/notification'

const LOOKS: Record<NotificationCategory, { Icon: LucideIcon; color: string }> =
  {
    [NotificationCategory.DEFAULT]: {
      Icon: Info,
      color: 'text-muted-foreground',
    },
    [NotificationCategory.INFO]: { Icon: Info, color: 'text-primary' },
    [NotificationCategory.SUCCESS]: {
      Icon: CheckCircle2,
      color: 'text-emerald-600 dark:text-emerald-400',
    },
    [NotificationCategory.WARNING]: {
      Icon: AlertCircle,
      color: 'text-destructive',
    },
    [NotificationCategory.DESTRUCTIVE]: {
      Icon: AlertTriangle,
      color: 'text-destructive',
    },
  }

export const NewsIcon = ({ news }: { news: Notification }) => {
  const { Icon, color } = LOOKS[news.category]
  return news.progress === null ? (
    <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', color)} aria-hidden />
  ) : (
    <Loader2
      className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground motion-safe:animate-spin'
      aria-hidden
    />
  )
}
