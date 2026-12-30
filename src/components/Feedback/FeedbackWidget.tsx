import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useBesidePanel } from '@/components/Artifacts/useBesidePanel'
import { useAssistantTourLauncher } from '@/components/Assistant/useAssistantTourLauncher'
import { useQuestionSender } from '@/components/Assistant/useQuestionSender'
import { SuggestionCard } from '@/components/Suggestion/SuggestionCard'
import { cn } from '@/lib/utils'
import { prepareAssistant } from '@/redux/asyncThunks/askDare'
import { newsSeen, readNewsAbout } from '@/redux/asyncThunks/notification'
import { closeFeedback } from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { HelpTab } from '@/redux/types/feedback'
import { HubButton } from './HubButton'
import { HubSidebar } from './HubSidebar'

// The sidebar covers a phone's screen, so there a new page closes it.
const NARROW = '(max-width: 767px)'
/** Over the chat, left of the open panel. A browser without anchors keeps it in the corner. */
const OVER_THE_CHAT =
  'supports-[anchor-name:--a]:right-[calc(anchor(--artifact-panel_left)+1rem)] supports-[anchor-name:--a]:bottom-[calc(anchor(--message-box_top)+0.5rem)]'

export function FeedbackWidget() {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const { isOpen, tab } = useAppSelector((state) => state.feedback)
  const { isOpen: isPanelOpen, isCovered } = useBesidePanel()
  useAssistantTourLauncher()
  useQuestionSender()

  // The builder has its own tools in the button's corner.
  const isWorkflowBuilder = /^\/workflows\/(create|[^/]+\/edit)/.test(pathname)

  useEffect(() => {
    if (!isOpen) return
    return () => {
      dispatch(newsSeen())
    }
  }, [isOpen, dispatch])

  useEffect(() => {
    dispatch(readNewsAbout(pathname))
    if (window.matchMedia(NARROW).matches) dispatch(closeFeedback())
  }, [pathname, dispatch])

  useEffect(() => {
    if (isOpen && tab === HelpTab.CHAT) dispatch(prepareAssistant())
  }, [isOpen, tab, dispatch])

  return (
    <div data-feedback-widget className='print:hidden'>
      {!isWorkflowBuilder && (
        <div
          className={cn(
            'fixed right-4 bottom-4 z-40',
            isPanelOpen && OVER_THE_CHAT,
            isCovered && 'invisible'
          )}
        >
          <SuggestionCard />
          <HubButton />
        </div>
      )}
      <div className='relative z-50'>
        <AnimatePresence>{isOpen && <HubSidebar />}</AnimatePresence>
      </div>
    </div>
  )
}
