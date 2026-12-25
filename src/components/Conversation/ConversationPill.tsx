import { useDispatch, useSelector } from 'react-redux'
import {
  updateConversationInput,
  saveDraftForConversation,
  clearDraftForConversation,
  addAttachedImage,
  clearAttachedImages,
  clearChatAttachments,
  selectAttachmentsUploading,
  updateSelectedMcpServers,
  updateSelectedDareTools,
} from '../../redux/conversationSlice'
import ChatAttachmentTray from './ChatAttachmentTray'
import { readAttachedImage } from '@/utils/files'
import { AppDispatch, RootState } from '../../redux/store'
import ModelPicker from './ModelPicker/index'
import { selectProjectById } from '@/redux/projectSlice'
import { isEnsembleActive } from '@/utils/ensemble'
import { toast } from '@/utils/toast'
import PromptSet from './PromptSet'
import { Message } from '../../redux/types/conversation'
import {
  sendMessage,
  updateConversation,
} from '../../redux/asyncThunks/conversation'
import SourcePicker from './SourcePicker/SourcePicker'
import ConversationReferenceSelect from './ConversationReferenceSelect'
import ModelConfigurationPanel from './ModelConfigurationPanel'
import ExportButton from './ExportButton'
import ImagePreview from './ImagePreview'
import ImageGenerationPanel from './ImageGenerationPanel'
import AudioTranscriptionPanel from './AudioTranscriptionPanel'
import ContextMeter from './ContextMeter'
import VoiceModeButton from './VoiceModeButton'
import { AlertCircle, ArrowUp, Loader2, Pencil, Square, X } from 'lucide-react'
import { useEffect, useRef, useState, useCallback } from 'react'
import clsx from 'clsx'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { MCPServerSelector } from '@/components/MCP/MCPServerSelector'
import { DareToolSelector } from '@/components/DareTools/DareToolSelector'
import { InteractionModePicker } from '@/components/InteractionMode/InteractionModePicker'
import { QuillPicker } from './QuillPicker'
import { useStopGeneration } from '@/hooks/useStopGeneration'
import { useMessageQueue } from '@/hooks/useMessageQueue'
import MessageQueueTray from './MessageQueueTray'
import {
  enqueueMessage,
  pauseMessageQueue,
  promoteQueuedMessage,
  removeQueuedMessage,
  resumeMessageQueue,
  type QueuedMessage,
} from '@/redux/messageQueueSlice'
import { editQueuedMessage } from '@/redux/asyncThunks/messageQueue'
import { editSocketMessage } from '@/redux/asyncThunks/socketMessages'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'

const QUILLMARK_SERVER_SLUG = 'quillmark'

interface ConversationPillProps {
  editMessageId: string | null
  onEditEnd: () => void
  onMessageSent?: () => void
  /** Counts up each time something else hands the user the message box. */
  focusRequest: number
  disabled?: boolean
}

const ConversationPill: React.FC<ConversationPillProps> = ({
  editMessageId,
  onEditEnd,
  onMessageSent,
  focusRequest,
  disabled = false,
}) => {
  const dispatch = useDispatch<AppDispatch>()
  const conversationInput = useSelector(
    (state: RootState) => state.conversation.conversationInput
  )
  const attachedImages = useSelector(
    (state: RootState) => state.conversation.attachedImages
  )
  const hasAttachedImages = attachedImages.length > 0
  const hasMessageContent =
    conversationInput.trim().length > 0 || hasAttachedImages
  const attachmentsUploading = useSelector(selectAttachmentsUploading)
  const stopGeneration = useStopGeneration()
  const streamingMessageId = useSelector((state: RootState) => {
    const messages = state.conversation.activeConversationMessages || []
    const last = messages[messages.length - 1]
    return last?.streaming ? last.id : undefined
  })
  const enableMcp = useFeatureFlag('enableMcp')
  const enableRag = useFeatureFlag('enableRag', true)
  const enableArtifacts = useFeatureFlag('enableArtifacts')
  // An assessment leaves the model picker and the settings it allows.
  const assessmentLocked = useSelector(selectIsAssessmentLocked)
  const activeConversation = useSelector(
    (state: RootState) => state.conversation.activeConversation
  )
  const isSocketConnected = useSelector(
    (state: RootState) => state.socket.connected
  )
  // The server refuses a send until this socket has joined the conversation's
  // room, so sending waits for the join instead of losing the message.
  const isJoined = useSelector(
    (state: RootState) =>
      state.socket.connected &&
      !!activeConversation &&
      state.socket.subscribedConversations.includes(
        activeConversation.conversationId
      )
  )
  const { queue, paused, replyInProgress } = useMessageQueue(
    activeConversation?.conversationId,
    isJoined && !disabled && !editMessageId
  )
  const isEditing = editMessageId !== null
  const canSend = isEditing
    ? conversationInput.trim().length > 0 && !replyInProgress
    : hasMessageContent && !attachmentsUploading
  // A message typed behind a running reply, or behind others already
  // waiting, takes its turn instead of sending straight away.
  const willQueue = !isEditing && (replyInProgress || queue.length > 0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const selectedModel = useSelector(
    (state: RootState) => state.conversation.selectedModel
  )
  const ensemble = useSelector(
    (state: RootState) => state.conversation.ensemble
  )
  const enableEnsemble = useFeatureFlag('enableEnsemble')
  // A seated panel or council answers through its chairman, so it is a model
  // choice in its own right.
  const hasModelChoice =
    selectedModel !== null || (enableEnsemble && isEnsembleActive(ensemble))
  const project = useSelector((state: RootState) =>
    selectProjectById(state, activeConversation?.project)
  )
  const [showModelWarning, setShowModelWarning] = useState(false)
  const [modelPickerRequest, setModelPickerRequest] = useState(0)
  const [selectedQuill, setSelectedQuill] = useState<string | null>(null)
  const mcpServers = useSelector((state: RootState) => state.mcp.servers)
  const mcpConnections = useSelector(
    (state: RootState) => state.mcp.connections
  )
  const hasQuillmarkConnection = mcpConnections.some(
    (connection) =>
      connection.isActive &&
      connection.hasCredentials &&
      connection.server.isActive &&
      connection.server.slug === QUILLMARK_SERVER_SLUG
  )
  const autoSaveEnabled = useSelector(
    (state: RootState) => state.conversation.autoSaveEnabled
  )
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const imageGenerationEnabled = useSelector(
    (state: RootState) =>
      activeConversation?.imageGenerationEnabled ??
      state.conversation.imageGenerationEnabled
  )
  const audioTranscriptionEnabled = useSelector(
    (state: RootState) =>
      activeConversation?.audioTranscriptionEnabled ??
      state.conversation.audioTranscriptionEnabled
  )
  const artifactsEnabled = useSelector(
    (state: RootState) =>
      activeConversation?.artifactsEnabled ??
      state.conversation.artifactsEnabled
  )
  const clearPendingDraftSave = useCallback(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current)
      debounceTimeoutRef.current = null
    }
  }, [debounceTimeoutRef])

  const debouncedSaveDraft = useCallback(
    (conversationId: string, text: string) => {
      clearPendingDraftSave()

      debounceTimeoutRef.current = setTimeout(() => {
        if (autoSaveEnabled && text.trim()) {
          dispatch(saveDraftForConversation({ conversationId, text }))
        }
      }, 500)
    },
    [dispatch, autoSaveEnabled, clearPendingDraftSave]
  )

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (disabled) return
    const newValue = event.target.value
    dispatch(updateConversationInput(newValue))

    if (activeConversation && autoSaveEnabled && !isEditing) {
      if (newValue.trim() === '') {
        // Clear draft if input is empty
        dispatch(clearDraftForConversation(activeConversation.conversationId))
      } else {
        debouncedSaveDraft(activeConversation.conversationId, newValue)
      }
    }
  }

  const handleQuillChange = (quillName: string | null) => {
    setSelectedQuill(quillName)

    // Return focus to the composer so the next Enter sends the message
    // (the picker popover otherwise keeps keyboard focus)
    textareaRef.current?.focus()

    // Ensure the quillmark MCP server is enabled when a quill is selected
    if (quillName && activeConversation) {
      const quillmarkServer = mcpServers.find(
        (server) => server.slug === QUILLMARK_SERVER_SLUG
      )
      const currentServerIds = activeConversation.selectedMcpServerIds || []
      if (quillmarkServer && !currentServerIds.includes(quillmarkServer.id)) {
        const serverIds = [...currentServerIds, quillmarkServer.id]
        dispatch(updateSelectedMcpServers(serverIds))
        dispatch(
          updateConversation({
            conversationId: activeConversation.conversationId,
            updates: { selectedMcpServerIds: serverIds },
          })
        )
      }
    }
  }

  const [stoppingMessageId, setStoppingMessageId] = useState<string>()
  const isStopping =
    !!streamingMessageId && stoppingMessageId === streamingMessageId

  const handleStopGeneration = () => {
    if (!activeConversation?.conversationId || isStopping) return
    setStoppingMessageId(streamingMessageId)
    dispatch(pauseMessageQueue(activeConversation.conversationId))
    stopGeneration(activeConversation.conversationId, streamingMessageId).then(
      (failure) => {
        if (!failure) return
        toast.error(failure)
        setStoppingMessageId(undefined)
      }
    )
  }

  const handleSendQueuedNow = (queued: QueuedMessage) => {
    dispatch(promoteQueuedMessage(queued.id))
    if (streamingMessageId) {
      stopGeneration(queued.conversationId, streamingMessageId)
    }
  }

  const handleEditQueued = (queued: QueuedMessage) => {
    if (isEditing) onEditEnd()
    dispatch(editQueuedMessage(queued))
    textareaRef.current?.focus()
  }

  const handleSendMessage = () => {
    if (disabled || !activeConversation || !canSend || !isJoined) return

    if (!hasModelChoice) {
      setShowModelWarning(true)
      setModelPickerRequest((request) => request + 1)
      return
    }

    setShowModelWarning(false)
    clearPendingDraftSave()

    const messageText = selectedQuill
      ? `${conversationInput}\n\n[Selected CMU document template: "${selectedQuill}"]`
      : conversationInput

    // Quill hint is attached to the outgoing message — clear the selection
    setSelectedQuill(null)

    if (editMessageId) {
      dispatch(
        editSocketMessage({ messageId: editMessageId, newContent: messageText })
      )
      onMessageSent?.()
      onEditEnd()
      return
    }

    if (willQueue) {
      dispatch(
        enqueueMessage({
          conversationId: activeConversation.conversationId,
          text: messageText,
          images: attachedImages,
        })
      )
    } else {
      const newMessage: Partial<Message> = {
        message: messageText,
      }

      onMessageSent?.()

      dispatch(sendMessage(newMessage))
    }
    dispatch(updateConversationInput(''))
    dispatch(clearDraftForConversation(activeConversation.conversationId))
    dispatch(clearAttachedImages())
    dispatch(clearChatAttachments())
  }

  const handleKeyPress = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (disabled) return
    if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
      event.preventDefault()
      handleSendMessage()
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (disabled) return
    const items = event.clipboardData?.items
    if (!items) return

    // Check if there's plain text in the clipboard
    // When copying from Word/rich text editors, clipboard contains both text and image
    // We should prioritize text in that case and let the default paste behavior handle it
    const hasText = Array.from(items).some((item) => item.type === 'text/plain')

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.indexOf('image') !== -1) {
        // Only handle image paste if there's no text (i.e., user is pasting a pure image)
        // This prevents Word/rich text clipboard images from being attached
        if (hasText) {
          continue
        }
        event.preventDefault()
        const file = item.getAsFile()
        if (file) {
          readAttachedImage(file, file.name || 'pasted-image.png')
            .then((image) => dispatch(addAttachedImage(image)))
            .catch(() => toast.error("Couldn't read the pasted image."))
        }
      }
    }
  }

  useEffect(() => {
    if (hasModelChoice) {
      setShowModelWarning(false)
    }
  }, [hasModelChoice])

  useEffect(() => {
    if (isEditing || focusRequest > 0) textareaRef.current?.focus()
  }, [isEditing, focusRequest])

  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`
    }
  }, [conversationInput])

  useEffect(() => {
    return () => {
      clearPendingDraftSave()
    }
  }, [clearPendingDraftSave])

  return (
    <>
      <div
        className={clsx(
          'flex w-full max-w-4xl flex-col justify-end rounded-2xl transition-all duration-300',
          imageGenerationEnabled || artifactsEnabled
            ? 'gradient-border'
            : 'border-2 border-border',
          disabled && 'pointer-events-none opacity-60'
        )}
      >
        {isEditing && (
          <div className='mb-2 flex w-full items-center gap-2 rounded-t-2xl rounded-b-sm border-b bg-muted px-6 py-3'>
            <Pencil className='mr-1 h-4 w-4 text-muted-foreground' />
            <span className='flex-1 text-base font-bold text-foreground'>
              Editing message
            </span>
            <button
              type='button'
              onClick={onEditEnd}
              className='ml-2 rounded-full p-1 hover:bg-accent'
              aria-label='Cancel edit'
            >
              <X className='-mr-2 h-5 w-5 text-muted-foreground' />
            </button>
          </div>
        )}
        {showModelWarning && (
          <div className='mx-4 mt-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-800 dark:bg-amber-950/40'>
            <AlertCircle className='h-4 w-4 shrink-0 text-amber-500' />
            <span className='text-sm text-amber-700 dark:text-amber-400'>
              Please select a model before sending a message.
            </span>
          </div>
        )}
        <MessageQueueTray
          queue={queue}
          paused={paused}
          onSendNow={handleSendQueuedNow}
          onEdit={handleEditQueued}
          onRemove={(queued) => dispatch(removeQueuedMessage(queued.id))}
          onResume={() =>
            activeConversation &&
            dispatch(resumeMessageQueue(activeConversation.conversationId))
          }
        />
        <ImagePreview />
        <ChatAttachmentTray />
        <div className='relative flex w-full items-center rounded-md px-4'>
          <textarea
            ref={textareaRef}
            value={conversationInput}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
            onPaste={handlePaste}
            placeholder={
              disabled
                ? 'Select a conversation to start chatting'
                : hasAttachedImages
                  ? 'Add a message (optional)'
                  : replyInProgress
                    ? 'Type to queue another message'
                    : project
                      ? `Ask anything in ${project.name}`
                      : 'Type message'
            }
            disabled={disabled}
            className={clsx(
              'h-14 w-full resize-none overflow-y-auto rounded-2xl bg-transparent py-4 pr-12 pl-2 text-sm font-normal text-foreground placeholder:text-muted-foreground focus:outline-hidden',
              disabled && 'cursor-not-allowed opacity-60'
            )}
            rows={1}
            style={{ minHeight: '3.5rem', maxHeight: '10rem' }}
          />
          <div className='absolute top-1/2 right-[16px] flex -translate-y-1/2 items-center gap-2'>
            <ContextMeter />
            {/* Voice Mode Button */}
            <VoiceModeButton disabled={disabled} />
            {/* Stop stays next to Send while a reply runs, so a typed
                follow-up never hides it. */}
            {streamingMessageId && !disabled && (
              <button
                type='button'
                disabled={isStopping}
                className='flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-default disabled:opacity-70'
                onClick={handleStopGeneration}
                aria-label={isStopping ? 'Stopping' : 'Stop generating'}
                title={isStopping ? 'Stopping…' : 'Stop generating'}
              >
                {isStopping ? (
                  <Loader2 className='h-3.5 w-3.5 animate-spin' />
                ) : (
                  <Square className='h-3 w-3 fill-current' />
                )}
              </button>
            )}
            {(!streamingMessageId || disabled || hasMessageContent) && (
              <button
                type='button'
                disabled={disabled || !canSend || !isJoined}
                title={
                  !isJoined
                    ? 'Connecting to the chat…'
                    : attachmentsUploading && !isEditing
                      ? 'Waiting for files to upload…'
                      : willQueue
                        ? 'Add to queue'
                        : undefined
                }
                className={clsx(
                  'flex h-8 w-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
                  disabled || !canSend || !isJoined
                    ? 'cursor-not-allowed bg-muted text-muted-foreground'
                    : 'cursor-pointer bg-secondary text-secondary-foreground hover:bg-secondary/80'
                )}
                onClick={handleSendMessage}
                aria-label={willQueue ? 'Add to queue' : 'Send message'}
              >
                <ArrowUp className='h-4 w-4' />
              </button>
            )}
          </div>
        </div>

        <div
          className={clsx(
            'relative mb-1 flex w-full flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between',
            disabled && 'pointer-events-none opacity-50'
          )}
        >
          <div className='@container flex min-w-0 flex-1 flex-wrap items-center gap-1.5 overflow-x-auto py-1 sm:flex-nowrap'>
            {enableRag && <SourcePicker />}
            {!assessmentLocked && (
              <>
                <PromptSet />
                <div className='h-8 w-[2px] shrink-0 rounded-lg bg-border'></div>
                <ConversationReferenceSelect />
              </>
            )}

            <InteractionModePicker />
            <ModelPicker openRequest={modelPickerRequest} />
            {enableMcp && (
              <MCPServerSelector
                selectedIds={activeConversation?.selectedMcpServerIds || []}
                onChange={(serverIds) => {
                  dispatch(updateSelectedMcpServers(serverIds))
                  if (activeConversation) {
                    dispatch(
                      updateConversation({
                        conversationId: activeConversation.conversationId,
                        updates: { selectedMcpServerIds: serverIds },
                      })
                    )
                  }
                }}
                disabled={!activeConversation}
              />
            )}
            {enableMcp && hasQuillmarkConnection && (
              <QuillPicker
                selectedQuill={selectedQuill}
                onChange={handleQuillChange}
                disabled={!activeConversation}
              />
            )}
            {enableArtifacts && !assessmentLocked && (
              <DareToolSelector
                selectedSlugs={activeConversation?.selectedDareToolSlugs || []}
                onChange={(slugs) => {
                  dispatch(updateSelectedDareTools(slugs))
                  if (activeConversation) {
                    dispatch(
                      updateConversation({
                        conversationId: activeConversation.conversationId,
                        updates: { selectedDareToolSlugs: slugs },
                      })
                    )
                  }
                }}
                disabled={!activeConversation}
              />
            )}
          </div>
          <div className='flex shrink-0 items-center justify-end gap-2 self-end sm:gap-3 sm:self-auto'>
            <div className={clsx(!imageGenerationEnabled && 'hidden')}>
              <ImageGenerationPanel />
            </div>
            <div className={clsx(!audioTranscriptionEnabled && 'hidden')}>
              <AudioTranscriptionPanel />
            </div>
            {!assessmentLocked && <ExportButton />}
            <ModelConfigurationPanel />
          </div>
        </div>
      </div>
      <div className='mt-2 flex items-center justify-center gap-2'>
        <span
          className={clsx(
            'h-2 w-2 rounded-full',
            isSocketConnected ? 'bg-green-500' : 'bg-red-500'
          )}
          title={isSocketConnected ? 'Socket connected' : 'Socket disconnected'}
        />
        <p
          role='status'
          className={clsx(
            'text-center text-sm',
            !disabled && !isSocketConnected
              ? 'font-medium text-foreground'
              : 'text-muted-foreground'
          )}
        >
          {disabled
            ? 'Select a conversation to start chatting'
            : isSocketConnected
              ? 'DARE Chat can make mistakes. Check important information.'
              : 'Chat is offline. Reconnecting… Your message stays here until it can send.'}
        </p>
      </div>
    </>
  )
}

export default ConversationPill
