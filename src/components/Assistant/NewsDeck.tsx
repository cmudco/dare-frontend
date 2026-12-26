import { useState } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { Reply } from 'lucide-react'
import { hubCardClass } from '@/constants/assistant'
import { useOpenLink } from '@/hooks/useOpenLink'
import { cn } from '@/lib/utils'
import { replyStarted } from '@/redux/assistantSlice'
import { askWhatHappened } from '@/redux/asyncThunks/askDare'
import { markNewsAsReadThunk } from '@/redux/asyncThunks/notification'
import { useAppDispatch } from '@/redux/hooks'
import { isProblem } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'
import { PillButton } from './PillButton'
import { TopicIcon } from './TopicIcon'

const CARDS_SHOWN = 3
const SWIPE_DISTANCE = 90

/** Which way the front card leaves; `stays` gives its place to what Ask DARE finds. */
type Exit = 'left' | 'right' | 'stays'

const variants: Variants = {
  arriving: { opacity: 0, y: 26, scale: 0.94 },
  placed: (depth: number) => ({
    opacity: 1,
    y: depth * 10,
    scale: 1 - depth * 0.05,
    transition: { type: 'spring', stiffness: 420, damping: 32 },
  }),
  leaving: (exit: Exit) =>
    exit === 'stays'
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          x: exit === 'left' ? -340 : 340,
          rotate: exit === 'left' ? -9 : 9,
          transition: { duration: 0.23, ease: 'easeIn' },
        },
}

/** What needs the user, one card at a time with the next ones behind it. */
export const NewsDeck = ({ waiting }: { waiting: Notification[] }) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()
  const [exit, setExit] = useState<Exit>('left')

  /** Setting it aside or taking the step deals with it. */
  const settle = (id: number, way: Exit) => {
    setExit(way)
    void dispatch(markNewsAsReadThunk([id]))
  }

  const face = (news: Notification) => {
    const { id, title, message, actionUrl, actionLabel } = news
    return (
      <>
        <div className='mb-3 flex items-start justify-between'>
          <TopicIcon news={news} />
          <span className='flex items-center gap-0.5 text-xs text-muted-foreground'>
            {waiting.length > 1 && `1 of ${waiting.length}`}
            <button
              type='button'
              aria-label={`Reply to “${title}”`}
              title='Reply'
              onClick={() => dispatch(replyStarted(id))}
              className='-my-1 flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-accent hover:text-foreground'
            >
              <Reply className='h-4 w-4' aria-hidden />
            </button>
          </span>
        </div>
        <h3 className='text-base leading-snug font-bold break-words'>
          {title}
        </h3>
        <p className='mt-1 text-sm leading-relaxed break-words text-muted-foreground'>
          {isProblem(news) ? 'Want me to look into it?' : message}
        </p>
        <div className='mt-4 flex gap-2'>
          <PillButton onClick={() => settle(id, 'left')}>Later</PillButton>
          {isProblem(news) ? (
            <PillButton
              main
              onClick={() => {
                setExit('stays')
                dispatch(askWhatHappened(id))
              }}
            >
              See why
            </PillButton>
          ) : (
            actionUrl && (
              <PillButton
                main
                onClick={() => {
                  settle(id, 'stays')
                  openLink(actionUrl)
                }}
              >
                {actionLabel}
              </PillButton>
            )
          )}
        </div>
      </>
    )
  }

  return (
    <div
      className={cn('relative', waiting.length > 1 && 'mb-5')}
      data-testid='news-deck'
    >
      <AnimatePresence initial={false} mode='popLayout' custom={exit}>
        {waiting.slice(0, CARDS_SHOWN).map((news, depth) => {
          const { id, title } = news
          const isFront = depth === 0
          return (
            <motion.article
              key={id}
              aria-label={title}
              aria-hidden={!isFront}
              custom={depth}
              variants={variants}
              initial='arriving'
              animate='placed'
              exit='leaving'
              drag={isFront && 'x'}
              dragSnapToOrigin
              onDragEnd={(_, { offset }) => {
                if (Math.abs(offset.x) > SWIPE_DISTANCE)
                  settle(id, offset.x < 0 ? 'left' : 'right')
              }}
              style={{ zIndex: CARDS_SHOWN - depth, originY: 1 }}
              className={cn(
                hubCardClass,
                isFront
                  ? 'relative cursor-grab active:cursor-grabbing'
                  : 'absolute inset-0'
              )}
            >
              {isFront && face(news)}
            </motion.article>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
