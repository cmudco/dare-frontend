import { ChevronRight } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { openNews } from '@/redux/asyncThunks/askDare'
import { useAppDispatch } from '@/redux/hooks'
import { isProblem, isUnread } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'
import { formatNotificationDate } from '@/utils/dateUtils'
import { NewsIcon } from './NewsIcon'

/** One piece of news in the sidebar; a click opens the chat about it. */
export const NewsItem = ({ news }: { news: Notification }) => {
  const dispatch = useAppDispatch()
  return (
    <button
      type='button'
      className='group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-hidden'
      onClick={() => void dispatch(openNews(news.id))}
    >
      <NewsIcon news={news} />
      <span className='min-w-0 flex-1'>
        <span
          className={cn(
            'block text-sm leading-5 break-words',
            isUnread(news) && 'font-medium'
          )}
        >
          {news.title}
        </span>
        {/* A problem says only that Ask DARE can explain it, which a click does. */}
        {!isProblem(news) && news.message !== news.title && (
          <span className='mt-0.5 line-clamp-2 text-xs leading-relaxed break-words text-muted-foreground'>
            {news.message}
          </span>
        )}
        {news.progress !== null && (
          <Progress
            value={news.progress}
            aria-label={news.title}
            className='mt-2 h-1'
          />
        )}
        <span className='mt-1 block text-[11px] text-muted-foreground'>
          {formatNotificationDate(news.createdAt)}
        </span>
      </span>
      <ChevronRight
        className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5'
        aria-hidden
      />
    </button>
  )
}
