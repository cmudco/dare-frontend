import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, MessageSquareText, SquarePen, X } from 'lucide-react'
import { AssistantChat } from '@/components/Assistant/AssistantChat'
import { AssistantHistoryMenu } from '@/components/Assistant/AssistantHistoryMenu'
import { NewsList } from '@/components/Assistant/NewsList'
import { Button } from '@/components/ui/button'
import { HUB_BUTTON_ID } from '@/lib/hubMotion'
import { startAssistantThread } from '@/redux/asyncThunks/assistant'
import { closeFeedback, feedbackTabChanged } from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectUnseenNews } from '@/redux/hubSelectors'
import { HelpTab } from '@/redux/types/feedback'
import { FeedbackForm } from './FeedbackForm'

const VIEWS: Record<HelpTab, ReactNode> = {
  [HelpTab.NEWS]: <NewsList />,
  [HelpTab.ASSISTANT]: <AssistantChat />,
  [HelpTab.FEEDBACK]: <FeedbackForm />,
}

/** Ask DARE: the news first, then a chat about any of it, or feedback. */
export const HubSidebar = () => {
  const dispatch = useAppDispatch()
  const ref = useRef<HTMLElement>(null)
  const tab = useAppSelector((state) => state.feedback.tab)
  const unseen = useAppSelector(selectUnseenNews).length
  const isNews = tab === HelpTab.NEWS

  // Whoever was in the sidebar when it closes is taken back to where they came from.
  const [opener] = useState(() => document.activeElement)
  useEffect(
    () => () => {
      if (document.activeElement !== document.body) return
      // The pop-up it was opened from is gone by now.
      const target = opener?.isConnected
        ? opener
        : document.getElementById(HUB_BUTTON_ID)
      if (target instanceof HTMLElement) target.focus()
    },
    [opener]
  )

  // The chat puts the focus in its message box.
  useEffect(() => {
    if (tab !== HelpTab.ASSISTANT) ref.current?.focus()
  }, [tab])

  return (
    <motion.aside
      ref={ref}
      tabIndex={-1}
      aria-label='Ask DARE'
      data-testid='hub-sidebar'
      initial={{ x: '100%' }}
      animate={{
        x: 0,
        transition: { type: 'spring', stiffness: 420, damping: 40 },
      }}
      exit={{ x: '100%', transition: { duration: 0.18, ease: 'easeIn' } }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented)
          dispatch(closeFeedback())
      }}
      className='fixed top-(--app-header-height) right-0 bottom-0 flex w-[400px] max-w-full flex-col border-l border-border bg-background text-foreground shadow-2xl outline-hidden'
    >
      <header className='flex h-12 shrink-0 items-center gap-1 border-b border-border pr-2 pl-4'>
        {isNews ? (
          <h2 className='text-sm font-semibold'>Ask DARE</h2>
        ) : (
          <Button
            variant='ghost'
            size='sm'
            className='-ml-2 h-8 gap-1.5 px-2 text-sm'
            onClick={() => dispatch(feedbackTabChanged(HelpTab.NEWS))}
          >
            <ArrowLeft className='h-4 w-4' aria-hidden />
            All news
            {unseen > 0 && (
              <span className='flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-dare px-1 text-[11px] font-bold text-dare-foreground tabular-nums'>
                {unseen}
                <span className='sr-only'> new</span>
              </span>
            )}
          </Button>
        )}
        <div className='ml-auto flex items-center gap-1'>
          {isNews && (
            <Button
              variant='ghost'
              size='sm'
              className='h-8 gap-1.5 px-2 text-xs text-muted-foreground'
              onClick={() => dispatch(feedbackTabChanged(HelpTab.FEEDBACK))}
            >
              <MessageSquareText className='h-4 w-4' aria-hidden />
              Feedback
            </Button>
          )}
          {tab !== HelpTab.FEEDBACK && <AssistantHistoryMenu />}
          {tab === HelpTab.ASSISTANT && (
            <Button
              variant='ghost'
              size='icon'
              className='h-8 w-8 text-muted-foreground'
              onClick={() => dispatch(startAssistantThread())}
              aria-label='New chat'
              title='New chat'
            >
              <SquarePen className='h-4 w-4' />
            </Button>
          )}
          <Button
            variant='ghost'
            size='icon'
            className='h-8 w-8 text-muted-foreground'
            onClick={() => dispatch(closeFeedback())}
            aria-label='Close Ask DARE'
          >
            <X className='h-4 w-4' />
          </Button>
        </div>
      </header>
      <motion.div
        key={tab}
        initial={{ opacity: 0, x: isNews ? -20 : 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className='min-h-0 flex-1'
      >
        {VIEWS[tab]}
      </motion.div>
    </motion.aside>
  )
}
