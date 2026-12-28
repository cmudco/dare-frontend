import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MessageCircleQuestion, X } from 'lucide-react'
import type { AppDispatch, RootState } from '@/redux/store'
import { AssistantChat } from '@/components/Assistant/AssistantChat'
import { SuggestionCard } from '@/components/Suggestion/SuggestionCard'
import { selectHasUnseenSuggestions } from '@/redux/suggestionSlice'
import { useAssistantTourLauncher } from '@/components/Assistant/useAssistantTourLauncher'
import { prepareAssistant } from '@/redux/asyncThunks/askDare'
import { startAssistantThread } from '@/redux/asyncThunks/assistant'
import {
  toggleFeedback,
  closeFeedback,
  feedbackTabChanged,
  setEmotion,
  setCategory,
  setMessage,
  removeScreenshot,
  prevStep,
  skipCategory,
  captureScreenshot,
  submitFeedback,
} from '@/redux/feedbackSlice'
import { FeedbackPanel } from './FeedbackPanel'
import { HelpTab } from '@/redux/types/feedback'
import { fabVariants } from './animations'

export function FeedbackWidget() {
  const feedbackRef = useRef<HTMLDivElement>(null)
  const dispatch = useDispatch<AppDispatch>()
  const location = useLocation()
  const isAnswering = useSelector(
    (state: RootState) => state.assistant.isAnswering
  )
  const hasSuggestions = useSelector(selectHasUnseenSuggestions)
  useAssistantTourLauncher()

  // Hide feedback widget on workflow builder pages (create/edit)
  const isWorkflowBuilderPage =
    location.pathname.includes('/workflows/') &&
    (location.pathname.includes('/edit') ||
      location.pathname.includes('/create'))

  const {
    isOpen,
    tab,
    currentStep,
    direction,
    data,
    isSubmitting,
    isCapturingScreenshot,
  } = useSelector((state: RootState) => state.feedback)

  // Auto-close after thank you step
  useEffect(() => {
    if (currentStep === 'thankyou') {
      const timer = setTimeout(() => {
        dispatch(closeFeedback())
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [currentStep, dispatch])

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        feedbackRef.current &&
        !feedbackRef.current.contains(event.target as Node)
      ) {
        if (isOpen && currentStep !== 'thankyou' && !isCapturingScreenshot) {
          dispatch(closeFeedback())
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, currentStep, isCapturingScreenshot, dispatch])

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return
      if (e.key === 'Escape') {
        dispatch(closeFeedback())
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, dispatch])

  // However the panel was opened: the button, the sidebar or a suggestion.
  useEffect(() => {
    if (isOpen && tab === HelpTab.ASSISTANT) dispatch(prepareAssistant())
  }, [isOpen, tab, dispatch])

  const handleToggle = () => dispatch(toggleFeedback())
  const handleTabChange = (next: HelpTab) => dispatch(feedbackTabChanged(next))
  const handleNewAssistantChat = () => {
    if (!isAnswering) dispatch(startAssistantThread())
  }
  const handleClose = () => dispatch(closeFeedback())
  const handleSetEmotion = (emotion: Parameters<typeof setEmotion>[0]) =>
    dispatch(setEmotion(emotion))
  const handleSetCategory = (category: Parameters<typeof setCategory>[0]) =>
    dispatch(setCategory(category))
  const handleSetMessage = (message: string) => dispatch(setMessage(message))
  const handleCaptureScreenshot = () => dispatch(captureScreenshot())
  const handleRemoveScreenshot = () => dispatch(removeScreenshot())
  const handleSubmit = () => dispatch(submitFeedback())
  const handleBack = () => dispatch(prevStep())
  const handleSkipCategory = () => dispatch(skipCategory())

  // Don't render on workflow builder pages
  if (isWorkflowBuilderPage) {
    return null
  }

  return (
    <div
      ref={feedbackRef}
      data-feedback-widget
      className='fixed right-4 bottom-4 z-50 print:hidden'
    >
      {/* Feedback Panel */}
      <FeedbackPanel
        isOpen={isOpen}
        tab={tab}
        onTabChange={handleTabChange}
        assistant={<AssistantChat />}
        onNewAssistantChat={handleNewAssistantChat}
        currentStep={currentStep}
        direction={direction}
        emotion={data.emotion}
        category={data.category}
        message={data.message}
        screenshot={data.screenshot}
        isSubmitting={isSubmitting}
        isCapturingScreenshot={isCapturingScreenshot}
        onClose={handleClose}
        onSetEmotion={handleSetEmotion}
        onSetCategory={handleSetCategory}
        onSetMessage={handleSetMessage}
        onCaptureScreenshot={handleCaptureScreenshot}
        onRemoveScreenshot={handleRemoveScreenshot}
        onSubmit={handleSubmit}
        onBack={handleBack}
        onSkipCategory={handleSkipCategory}
      />

      <SuggestionCard />

      {/* FAB Button */}
      <motion.button
        variants={fabVariants}
        initial='idle'
        animate={isOpen ? 'tap' : 'idle'}
        whileHover='hover'
        whileTap='tap'
        onClick={handleToggle}
        className={`relative flex h-9 w-9 items-center justify-center rounded-full bg-dare-gradient text-white shadow-md shadow-black/25 transition-shadow duration-300 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-background ${isOpen ? 'shadow-lg shadow-primary/40' : ''} `}
        aria-label={
          isOpen
            ? 'Close help'
            : hasSuggestions
              ? 'Ask DARE or send feedback, new suggestions'
              : 'Ask DARE or send feedback'
        }
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <X className='h-3.5 w-3.5' />
        ) : (
          <MessageCircleQuestion className='h-4 w-4' />
        )}
        {hasSuggestions && !isOpen && (
          <span
            data-testid='suggestion-dot'
            className='absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-dare ring-2 ring-background'
          />
        )}
      </motion.button>
    </div>
  )
}
