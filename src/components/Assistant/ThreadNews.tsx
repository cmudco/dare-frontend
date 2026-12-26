import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useOpenLink } from '@/hooks/useOpenLink'
import { markNewsAsReadThunk } from '@/redux/asyncThunks/notification'
import { useAppDispatch } from '@/redux/hooks'
import { isProblem, isUnread } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'
import { NewsIcon } from './NewsIcon'

/** The news a chat is about, kept above it; later news about it shows here too. */
export const ThreadNews = ({ news }: { news: Notification }) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()
  const { pathname } = useLocation()
  const { id, title, message, progress, actionUrl } = news
  const isNew = isUnread(news)

  useEffect(() => {
    if (isNew) void dispatch(markNewsAsReadThunk([id]))
  }, [id, isNew, dispatch])

  return (
    <div
      role='status'
      data-testid='thread-news'
      className='flex items-start gap-3 border-b border-border bg-muted/40 px-4 py-3'
    >
      <NewsIcon news={news} />
      <div className='min-w-0 flex-1'>
        <p className='text-sm leading-5 font-medium break-words'>{title}</p>
        {!isProblem(news) && message !== title && (
          <p className='mt-0.5 text-xs leading-relaxed break-words text-muted-foreground'>
            {message}
          </p>
        )}
        {progress !== null && (
          <Progress value={progress} aria-label={title} className='mt-2 h-1' />
        )}
      </div>
      {actionUrl && actionUrl !== pathname && (
        <Button
          size='sm'
          variant='outline'
          className='h-7 px-2.5 text-xs'
          onClick={() => openLink(actionUrl)}
        >
          Open
        </Button>
      )}
    </div>
  )
}
