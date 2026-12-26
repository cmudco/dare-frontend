import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useAssistantTourLauncher } from '@/components/Assistant/useAssistantTourLauncher'
import { useQuestionSender } from '@/components/Assistant/useQuestionSender'
import { SuggestionCard } from '@/components/Suggestion/SuggestionCard'
import { prepareAssistant } from '@/redux/asyncThunks/askDare'
import { newsSeen, readNewsAbout } from '@/redux/asyncThunks/notification'
import { closeFeedback } from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { HelpTab } from '@/redux/types/feedback'
import { HubButton } from './HubButton'
import { HubSidebar } from './HubSidebar'

// The sidebar covers a phone's screen, so there a new page closes it.
const NARROW = '(max-width: 767px)'

export function FeedbackWidget() {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const { isOpen, tab } = useAppSelector((state) => state.feedback)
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
        <div className='fixed right-4 bottom-4 z-40'>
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
