import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, SquarePen, X } from 'lucide-react'
import { AssistantChat } from '@/components/Assistant/AssistantChat'
import { ChannelMenu } from '@/components/Assistant/ChannelMenu'
import { ChannelRail } from '@/components/Assistant/ChannelRail'
import { useChannels } from '@/components/Assistant/useChannels'
import { Button } from '@/components/ui/button'
import { HUB_BUTTON_ID } from '@/lib/hubMotion'
import { startChat } from '@/redux/asyncThunks/askDare'
import { closeFeedback, feedbackTabChanged } from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { RootState } from '@/redux/store'
import { ChannelKind } from '@/redux/types/channel'
import { HelpTab } from '@/redux/types/feedback'
import { FeedbackForm } from './FeedbackForm'

const selectTitle = ({ assistant, project }: RootState) => {
  const { channel, chats } = assistant
  switch (channel.kind) {
    case ChannelKind.TODAY:
      return ['Today', 'Everything Ask DARE noticed']
    case ChannelKind.PROJECT:
      return [
        project.projects.find(({ id }) => id === channel.id)?.name ?? 'Project',
        'Only what belongs to this project',
      ]
    case ChannelKind.CHAT:
      return [
        chats.find(({ id }) => id === channel.id)?.title ?? 'New chat',
        'Chat with Ask DARE',
      ]
  }
}

/** Ask DARE: a rail of channels, and the open one beside it. */
export const HubSidebar = () => {
  const dispatch = useAppDispatch()
  const ref = useRef<HTMLElement>(null)
  const tab = useAppSelector((state) => state.feedback.tab)
  const opened = useAppSelector((state) => state.assistant.threadRequest)
  const [title, detail] = useAppSelector(selectTitle, (a, b) => a[0] === b[0])
  const isChat = tab === HelpTab.CHAT
  useChannels()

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

  // Dealing with a card removes the button that had the focus, so no element does.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { activeElement, body } = document
      const isHere =
        activeElement === body || !!ref.current?.contains(activeElement)
      if (event.key === 'Escape' && !event.defaultPrevented && isHere)
        dispatch(closeFeedback())
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [dispatch])

  // The chat puts the focus in its message box.
  useEffect(() => {
    if (!isChat) ref.current?.focus()
  }, [isChat])

  return (
    <motion.aside
      ref={ref}
      tabIndex={-1}
      aria-label='Ask DARE'
      data-testid='hub-sidebar'
      initial={{ x: 'calc(100% + 24px)' }}
      animate={{
        x: 0,
        transition: { type: 'spring', stiffness: 380, damping: 36 },
      }}
      exit={{
        x: 'calc(100% + 24px)',
        transition: { duration: 0.2, ease: 'easeIn' },
      }}
      className='fixed inset-0 flex overflow-hidden bg-background text-foreground outline-hidden md:inset-y-3 md:right-3 md:left-auto md:w-[474px] md:rounded-3xl md:border md:border-border md:shadow-[0_30px_70px_-18px_rgb(0_0_0/0.38),0_6px_18px_rgb(0_0_0/0.09)]'
    >
      <ChannelRail />
      <div className='flex min-w-0 flex-1 flex-col'>
        <header className='flex h-15.5 shrink-0 items-center gap-0.5 border-b border-border pr-2.5 pl-4.5'>
          {isChat ? (
            <div className='min-w-0 flex-1'>
              <h2 className='truncate text-[15px] leading-5 font-bold'>
                {title}
              </h2>
              <p className='truncate text-xs text-muted-foreground'>{detail}</p>
            </div>
          ) : (
            <div className='flex-1'>
              <Button
                variant='ghost'
                size='sm'
                className='-ml-2 gap-1.5 rounded-full px-3 text-sm'
                onClick={() => dispatch(feedbackTabChanged(HelpTab.CHAT))}
              >
                <ArrowLeft className='h-4 w-4' aria-hidden />
                Ask DARE
              </Button>
            </div>
          )}
          {isChat && (
            <>
              <ChannelMenu />
              <HeaderButton
                label='New chat'
                onClick={() => void dispatch(startChat())}
              >
                <SquarePen />
              </HeaderButton>
            </>
          )}
          <HeaderButton
            label='Close Ask DARE'
            onClick={() => dispatch(closeFeedback())}
          >
            <X />
          </HeaderButton>
        </header>
        <motion.div
          // Not the channel: a new chat gets its id while the user is typing.
          key={isChat ? opened : tab}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className='min-h-0 flex-1'
        >
          {isChat ? <AssistantChat /> : <FeedbackForm />}
        </motion.div>
      </div>
    </motion.aside>
  )
}

interface HeaderButtonProps {
  label: string
  onClick: () => void
  children: React.ReactNode
}

const HeaderButton = ({ label, onClick, children }: HeaderButtonProps) => (
  <Button
    variant='ghost'
    size='icon'
    className='h-9 w-9 rounded-full text-muted-foreground [&_svg]:size-4.5'
    onClick={onClick}
    aria-label={label}
    title={label}
  >
    {children}
  </Button>
)
