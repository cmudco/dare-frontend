import React, { useCallback, useEffect, useState, useRef, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import { AppDispatch, RootState } from '../../redux/store'
import {
  updateConversationInput,
  updateActiveConversation,
  loadDraftForConversation,
  messageEdited,
  saveDraftForConversation,
  clearConversation,
} from '../../redux/conversationSlice'
import {
  updateConversationFeedbackTracking,
  forkConversation,
  fetchConversationMessages,
} from '@/redux/asyncThunks/conversation'
import { useSocketSubscription } from '@/hooks/useSocketSubscription'
import { useChatFileDrop } from '../../hooks/useChatFileDrop'
import { FEEDBACK_AUTO_TRIGGER_CONFIG } from '@/config/feedback'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { Conversation, isSenderMessage } from '@/redux/types/conversation'
import { Card } from '../ui/card'
import { getConversationAPI } from '@/api/conversation'
import { toast } from '@/utils/toast'
import ConversationPill from './ConversationPill'
import ForkConfirmDialog from '../shared/ForkConfirmDialog'
import NewConversation from './NewConversation'
import EmptyConversation from './EmptyConversation'
import SendRefusalAlert from './SendRefusalAlert'
import FileDropOverlay from './FileDropOverlay'
import MessageList from './MessageList'
import ArtifactPanel from '../Artifacts/ArtifactPanel'
import { useBesidePanel } from '../Artifacts/useBesidePanel'
import ListNotice from '../Artifacts/ListNotice'
import { useConversationFiles } from '@/hooks/useConversationFiles'
import ProjectContextBar from '../Projects/ProjectContextBar'
import AssessmentClosedNotice from '../Assessment/AssessmentClosedNotice'
import { selectActiveChatClosedByAssessment } from '@/redux/assessmentSlice'

// ════════════════════════════════════════════════════════════════════════════
// HELPERS
// ════════════════════════════════════════════════════════════════════════════

function shouldShowAutoFeedback(
  conversation: Conversation | null,
  messageCount: number
): boolean {
  if (!FEEDBACK_AUTO_TRIGGER_CONFIG.ENABLE_AUTO_TRIGGER || !conversation) {
    return false
  }

  const promptCount = conversation.feedbackAutoPromptCount || 0
  if (
    promptCount >=
    FEEDBACK_AUTO_TRIGGER_CONFIG.MAX_AUTO_PROMPTS_PER_CONVERSATION
  ) {
    return false
  }

  const lastPromptMessageCount =
    conversation.feedbackLastPromptMessageCount || 0
  const messagesSinceLastPrompt = messageCount - lastPromptMessageCount
  if (
    messagesSinceLastPrompt <
    FEEDBACK_AUTO_TRIGGER_CONFIG.MIN_MESSAGES_BETWEEN_AUTO_PROMPTS
  ) {
    return false
  }

  if (conversation.feedbackLastPromptTimestamp) {
    const lastPromptTime = new Date(
      conversation.feedbackLastPromptTimestamp
    ).getTime()
    const timeSinceLastPrompt = Date.now() - lastPromptTime
    if (
      timeSinceLastPrompt <
      FEEDBACK_AUTO_TRIGGER_CONFIG.MIN_TIME_BETWEEN_PROMPTS_MS
    ) {
      return false
    }
  }

  return true
}

// ════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ════════════════════════════════════════════════════════════════════════════

const ActiveConversation: React.FC = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { id } = useParams<{ id: string }>()
  const enableSharing = useFeatureFlag('enableSharing')
  const enableArtifacts = useFeatureFlag('enableArtifacts')

  // Redux state
  const activeConversation = useSelector(
    (state: RootState) => state.conversation?.activeConversation
  )
  const conversationHistory = useSelector(
    (state: RootState) => state.conversation?.activeConversationMessages || []
  )
  const conversations = useSelector(
    (state: RootState) => state.conversation?.conversations || []
  )
  const conversationListStatus = useSelector(
    (state: RootState) => state.conversation.conversationListStatus
  )
  const conversationInput = useSelector(
    (state: RootState) => state.conversation.conversationInput
  )
  const autoSaveEnabled = useSelector(
    (state: RootState) => state.conversation.autoSaveEnabled
  )
  const closedByAssessment = useSelector(selectActiveChatClosedByAssessment)
  const { whileCovered } = useBesidePanel()

  // Local state
  const editMessageId = useSelector(
    (state: RootState) => state.conversation.editMessageId
  )
  const [shouldShowAutoFeedbackModal, setShouldShowAutoFeedbackModal] =
    useState(false)
  const [scrollToBottomRequest, setScrollToBottomRequest] = useState(0)
  const [composerFocusRequest, setComposerFocusRequest] = useState(0)
  const [showForkDialog, setShowForkDialog] = useState(false)

  // Resolve and load files for forked/shared conversations
  useConversationFiles(activeConversation)

  // Refs
  const hasCheckedAutoFeedback = useRef(false)
  const prevActiveConversationRef = useRef<typeof activeConversation>(null)

  // Hooks
  const {
    isDragging,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
  } = useChatFileDrop()

  // Socket subscription
  useSocketSubscription(activeConversation?.conversationId)

  // ──────────────────────────────────────────────────────────────────────────
  // EFFECTS
  // ──────────────────────────────────────────────────────────────────────────

  // Open the chat the URL names, or the most recent one when it names none.
  useEffect(() => {
    if (activeConversation) return
    const openChat = (conversation: Conversation) => {
      dispatch(updateActiveConversation(conversation))
      dispatch(fetchConversationMessages(conversation.conversationId))
    }
    const listed = id
      ? conversations.find((c) => c.conversationId === id)
      : conversations[0]
    if (listed) openChat(listed)
    if (listed || !id || conversationListStatus !== 'succeeded') return
    // Someone else's chat, shared or published, is not in the user's list.
    let isWanted = true
    getConversationAPI(id)
      .then((conversation) => isWanted && openChat(conversation))
      .catch(() => isWanted && toast.error("Couldn't open that chat."))
    return () => {
      isWanted = false
    }
  }, [id, conversations, conversationListStatus, activeConversation, dispatch])

  // The URL and the open chat follow each other; the one that changed leads. A
  // link or Back closes the chat, and the effect above opens the one it names.
  const activeConversationId = activeConversation?.conversationId
  const lastUrlId = useRef(id)
  useEffect(() => {
    const hasUrlMoved = lastUrlId.current !== id
    lastUrlId.current = id
    // With no chat open, the effect above has just opened the one the URL names.
    if (!activeConversationId || id === activeConversationId) return
    if (hasUrlMoved) dispatch(updateActiveConversation(null))
    else navigate(`/conversation/${activeConversationId}`)
  }, [id, activeConversationId, dispatch, navigate])
  // Closed when the page is left too, so that coming back loads fresh messages.
  useEffect(
    () => () => {
      dispatch(updateActiveConversation(null))
    },
    [dispatch]
  )

  // Clear conversation state when switching
  useEffect(() => {
    if (activeConversation) {
      dispatch(clearConversation())
      dispatch(updateConversationInput(''))
    }
    // Metadata changes must not clear the composer; reset only when the conversation ID changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversation?.conversationId, dispatch])

  // Reset edit state on conversation change
  useEffect(() => {
    dispatch(messageEdited(null))
  }, [activeConversation?.conversationId, dispatch])

  // Draft save/load on conversation switch
  useEffect(() => {
    const prevConversation = prevActiveConversationRef.current
    const currentConversation = activeConversation

    if (
      prevConversation?.conversationId !== currentConversation?.conversationId
    ) {
      // Save draft for previous conversation; text being edited is not one
      if (
        prevConversation &&
        !editMessageId &&
        autoSaveEnabled &&
        conversationInput.trim()
      ) {
        dispatch(
          saveDraftForConversation({
            conversationId: prevConversation.conversationId,
            text: conversationInput,
          })
        )
      }

      // Load draft for current conversation
      if (currentConversation) {
        dispatch(loadDraftForConversation(currentConversation.conversationId))
      }

      prevActiveConversationRef.current = currentConversation
    }
    // Draft ownership changes by ID; metadata object identity is not a conversation-switch signal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeConversation?.conversationId,
    autoSaveEnabled,
    conversationInput,
    dispatch,
  ])

  // Auto-trigger feedback modal
  const lastMessageStreaming = useMemo(
    () => conversationHistory[conversationHistory.length - 1]?.streaming,
    [conversationHistory]
  )

  useEffect(() => {
    if (
      !activeConversation ||
      conversationHistory.length === 0 ||
      hasCheckedAutoFeedback.current
    ) {
      return
    }

    const lastMessage = conversationHistory[conversationHistory.length - 1]
    if (isSenderMessage(lastMessage) || lastMessage.streaming) {
      return
    }

    const nModelMessages = conversationHistory.filter(
      (m) => !isSenderMessage(m)
    ).length
    const shouldTrigger = shouldShowAutoFeedback(
      activeConversation,
      nModelMessages
    )

    if (shouldTrigger) {
      hasCheckedAutoFeedback.current = true
      dispatch(
        updateConversationFeedbackTracking({
          conversationId: activeConversation.conversationId,
          feedbackAutoPromptCount:
            (activeConversation.feedbackAutoPromptCount || 0) + 1,
          feedbackLastPromptMessageCount: nModelMessages,
          feedbackLastPromptTimestamp: new Date().toISOString(),
        })
      )
      setShouldShowAutoFeedbackModal(true)
      setTimeout(() => setShouldShowAutoFeedbackModal(false), 0)
    }
    // History dependencies track count and streaming completion, rather than every token update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    conversationHistory.length,
    activeConversation,
    lastMessageStreaming,
    dispatch,
  ])

  // Reset auto-feedback check on conversation switch
  useEffect(() => {
    hasCheckedAutoFeedback.current = false
    setShouldShowAutoFeedbackModal(false)
  }, [activeConversation?.conversationId])

  // ──────────────────────────────────────────────────────────────────────────
  // HANDLERS
  // ──────────────────────────────────────────────────────────────────────────

  const handleMessageSent = useCallback(() => {
    setScrollToBottomRequest((request) => request + 1)
  }, [])

  // Editing borrows the composer: an unsent message is put aside as the draft
  // and comes back when the edit is sent or cancelled.
  const handleEditMessage = (messageId: string, content: string) => {
    if (
      activeConversation &&
      !editMessageId &&
      autoSaveEnabled &&
      conversationInput.trim()
    ) {
      dispatch(
        saveDraftForConversation({
          conversationId: activeConversation.conversationId,
          text: conversationInput,
        })
      )
    }
    dispatch(messageEdited(messageId))
    dispatch(updateConversationInput(content))
  }

  const handleEditEnd = () => {
    if (!activeConversation) return
    dispatch(messageEdited(null))
    dispatch(loadDraftForConversation(activeConversation.conversationId))
  }

  // The step joins whatever the user has already typed.
  const handleChangeStep = (step: string) => {
    dispatch(
      updateConversationInput(
        [conversationInput.trim(), step].filter(Boolean).join('\n\n')
      )
    )
    setComposerFocusRequest((request) => request + 1)
  }

  const handleForkAndContinue = () => {
    setShowForkDialog(true)
  }

  const handleConfirmFork = async () => {
    if (!activeConversation) return
    try {
      const forked = await dispatch(
        forkConversation(activeConversation.conversationId)
      ).unwrap()
      setShowForkDialog(false)
      dispatch(updateActiveConversation(forked))
      dispatch(fetchConversationMessages(forked.conversationId))
      navigate(`/conversation/${forked.conversationId}`)
    } catch (err) {
      console.error('Error forking:', err)
      setShowForkDialog(false)
    }
  }

  const handleCancelFork = () => {
    setShowForkDialog(false)
  }

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER
  // ──────────────────────────────────────────────────────────────────────────

  return (
    <>
      <SendRefusalAlert />
      <div className='relative flex h-full min-h-0 min-w-0 flex-1 overflow-hidden'>
        <Card
          {...(enableArtifacts && whileCovered)}
          className='relative flex min-h-0 min-w-0 flex-1 flex-col justify-end rounded-none border-none bg-background'
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <FileDropOverlay isVisible={isDragging} />
          <div className='flex min-h-0 min-w-0 flex-1 flex-col justify-between'>
            <ProjectContextBar />
            {!activeConversation && <NewConversation />}
            {activeConversation && conversationHistory.length === 0 && (
              <EmptyConversation />
            )}
            {activeConversation && conversationHistory.length > 0 && (
              <MessageList
                onEditMessage={
                  closedByAssessment ? undefined : handleEditMessage
                }
                onChangeStep={
                  closedByAssessment ||
                  activeConversation.isOwner === false ||
                  editMessageId
                    ? undefined
                    : handleChangeStep
                }
                shouldShowAutoFeedbackModal={shouldShowAutoFeedbackModal}
                conversationId={activeConversation?.conversationId}
                scrollToBottomRequest={scrollToBottomRequest}
              />
            )}
            <div className='flex w-full shrink-0 flex-col items-center justify-center px-3 pb-2 [anchor-name:--message-box] sm:px-4'>
              {activeConversation && enableArtifacts && (
                <ListNotice
                  conversationId={activeConversation.conversationId}
                />
              )}
              {/* Read-only banner for shared conversations */}
              {enableSharing &&
                activeConversation &&
                activeConversation.isOwner === false && (
                  <div className='mb-2 flex w-full max-w-3xl items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 dark:border-amber-800 dark:bg-amber-950/30'>
                    <span className='text-sm text-amber-700 dark:text-amber-400'>
                      This is a shared conversation (read-only)
                    </span>
                    <button
                      onClick={handleForkAndContinue}
                      className='ml-3 shrink-0 rounded-md bg-amber-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-600'
                    >
                      Fork & Continue
                    </button>
                  </div>
                )}
              {closedByAssessment ? (
                <AssessmentClosedNotice />
              ) : (
                <ConversationPill
                  editMessageId={editMessageId}
                  onEditEnd={handleEditEnd}
                  onMessageSent={handleMessageSent}
                  focusRequest={composerFocusRequest}
                  disabled={
                    !activeConversation || activeConversation.isOwner === false
                  }
                />
              )}
            </div>
          </div>
        </Card>
        {enableArtifacts && <ArtifactPanel />}
      </div>

      <ForkConfirmDialog
        isOpen={showForkDialog}
        title={activeConversation?.title || 'Untitled Conversation'}
        entityType='conversation'
        copiedItems={[
          'All messages and conversation history',
          'Conversation settings and configuration',
          'File selections (shared from the original owner)',
        ]}
        onConfirm={handleConfirmFork}
        onCancel={handleCancelFork}
      />
    </>
  )
}

export default ActiveConversation
