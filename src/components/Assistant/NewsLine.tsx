import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Reply } from 'lucide-react'
import ProjectIcon from '@/components/Projects/ProjectIcon'
import { Progress } from '@/components/ui/progress'
import { useOpenLink } from '@/hooks/useOpenLink'
import { cn } from '@/lib/utils'
import { replyStarted } from '@/redux/assistantSlice'
import { askWhatHappened, showChannel } from '@/redux/asyncThunks/askDare'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { isProblem } from '@/redux/notificationSlice'
import { ChannelKind } from '@/redux/types/channel'
import type { Notification } from '@/redux/types/notification'
import { formatTime } from '@/utils/dateUtils'
import { NewsIcon } from './NewsIcon'
import { PillButton } from './PillButton'

const OPENING_MS = 300

interface NewsLineProps {
  news: Notification
  isOpen: boolean
  onToggle: () => void
}

/** News that asks nothing: one line, which opens in place to be read or answered. */
export const NewsLine = ({ news, isOpen, onToggle }: NewsLineProps) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()
  const ref = useRef<HTMLDivElement>(null)
  const { id, title, message, progress, actionUrl, actionLabel } = news
  const channel = useAppSelector((state) => state.assistant.channel)
  const project = useAppSelector((state) =>
    channel.kind === ChannelKind.TODAY
      ? state.project.projects.find((item) => item.id === news.projectId)
      : undefined
  )

  // The box below may cover what just opened.
  useEffect(() => {
    if (!isOpen) return
    const timer = setTimeout(
      () =>
        ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      OPENING_MS
    )
    return () => clearTimeout(timer)
  }, [isOpen])

  return (
    <div
      ref={ref}
      data-testid='news-line'
      className={cn(
        'rounded-2xl border transition-colors',
        isOpen
          ? 'my-1 border-border bg-card shadow-md'
          : 'border-transparent hover:bg-muted/60'
      )}
    >
      <div className='flex items-center gap-2 pr-3'>
        <button
          type='button'
          aria-expanded={isOpen}
          onClick={onToggle}
          className='flex min-w-0 flex-1 items-start gap-2.5 rounded-2xl py-2 pl-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden'
        >
          <NewsIcon news={news} />
          <span
            className={cn(
              'min-w-0 flex-1 text-sm leading-5 font-semibold',
              isOpen ? 'break-words' : 'truncate'
            )}
          >
            {title}
          </span>
        </button>
        {project && (
          <button
            type='button'
            onClick={() =>
              void dispatch(
                showChannel({ kind: ChannelKind.PROJECT, id: project.id })
              )
            }
            aria-label={`Open the channel of ${project.name}`}
            title={project.name}
            className='rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
          >
            <ProjectIcon icon={project.icon} className='h-3.5 w-3.5' />
          </button>
        )}
        <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
          {progress === null ? formatTime(news.createdAt) : `${progress}%`}
        </span>
      </div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className='overflow-hidden'
          >
            <div className='pr-3.5 pb-3.5 pl-9.5'>
              {message !== title && (
                <p className='text-sm leading-relaxed break-words text-muted-foreground'>
                  {isProblem(news) ? 'Want me to look into it?' : message}
                </p>
              )}
              {progress !== null && (
                <Progress
                  value={progress}
                  aria-label={title}
                  className='mt-2.5 h-1'
                />
              )}
              <div className='mt-3 flex gap-2'>
                <PillButton
                  className='h-9'
                  onClick={() => dispatch(replyStarted(id))}
                >
                  <Reply className='h-4 w-4' aria-hidden />
                  Reply
                </PillButton>
                {isProblem(news) ? (
                  <PillButton
                    main
                    className='h-9'
                    onClick={() => dispatch(askWhatHappened(id))}
                  >
                    See why
                  </PillButton>
                ) : (
                  actionUrl && (
                    <PillButton
                      main
                      className='h-9'
                      onClick={() => openLink(actionUrl)}
                    >
                      {actionLabel || 'Open'}
                    </PillButton>
                  )
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
