import { useSelector } from 'react-redux'
import { useEffect, useRef, useMemo } from 'react'
import { ChevronDown } from 'lucide-react'
import { useBesidePanel } from '@/components/Artifacts/useBesidePanel'
import { cn } from '@/lib/utils'
import { RootState } from '../../redux/store'
import { isSenderMessage } from '../../redux/types/conversation'
import Message from './Message'
import { NextActionCard } from './NextAction/NextActionCard'
import { useAutoScroll } from '../../hooks/useAutoScroll'

interface MessageListProps {
  onEditMessage?: (id: string, content: string) => void
  /** Set when the user may write in this chat. */
  onChangeStep?: (step: string) => void
  shouldShowAutoFeedbackModal?: boolean
  conversationId?: string
  scrollToBottomRequest?: number
}

const MessageList = ({
  onEditMessage,
  onChangeStep,
  shouldShowAutoFeedbackModal,
  conversationId,
  scrollToBottomRequest = 0,
}: MessageListProps) => {
  const messages = useSelector(
    (state: RootState) => state.conversation.activeConversationMessages
  )
  const { isOpen: isPanelOpen } = useBesidePanel()

  const {
    containerRef,
    anchorRef,
    showScrollButton,
    forceScrollToBottom,
    scrollToBottom,
    handleScrollToBottomClick,
  } = useAutoScroll()

  const prevConversationIdRef = useRef<string | undefined>(conversationId)
  const prevStreamingMessageIdRef = useRef<string | undefined>(undefined)
  const isOpenedRef = useRef(false)

  const streamingMessageId = useMemo(() => {
    const last = messages[messages.length - 1]
    return last?.streaming ? last.id : undefined
  }, [messages])
  const isStreaming = Boolean(streamingMessageId)
  const latest = messages[messages.length - 1]

  // Later turns answer the old text, so only the latest message can change,
  // and only once its reply is done.
  const editableMessageId = useMemo(
    () =>
      isStreaming
        ? undefined
        : [...messages].reverse().find(isSenderMessage)?.id,
    [messages, isStreaming]
  )

  // Force scroll on conversation switch
  useEffect(() => {
    if (conversationId !== prevConversationIdRef.current) {
      prevConversationIdRef.current = conversationId
      isOpenedRef.current = false
      // Small delay to allow messages to render
      requestAnimationFrame(() => {
        forceScrollToBottom('auto')
      })
    }
  }, [conversationId, forceScrollToBottom])

  // The assistant arrives after the send-triggered scroll. Force one more
  // scroll when that new stream starts, then respect user scrolling normally.
  useEffect(() => {
    if (
      streamingMessageId &&
      streamingMessageId !== prevStreamingMessageIdRef.current
    ) {
      forceScrollToBottom('auto')
    }

    prevStreamingMessageIdRef.current = streamingMessageId
  }, [streamingMessageId, forceScrollToBottom])

  // Scroll on new messages - respects user scroll state. A chat opens at its
  // end: gliding there would start every visual on the way.
  useEffect(() => {
    const jumps = isStreaming || !isOpenedRef.current
    scrollToBottom(jumps ? 'auto' : 'smooth')
    isOpenedRef.current = true
  }, [messages, scrollToBottom, isStreaming])

  // A send request originates from the composer, so it cannot be missed if
  // user and assistant socket messages arrive in the same render.
  useEffect(() => {
    if (scrollToBottomRequest > 0) forceScrollToBottom('auto')
  }, [scrollToBottomRequest, forceScrollToBottom])

  return (
    <div className='relative min-h-0 flex-1'>
      <div
        ref={containerRef}
        className='flex h-full min-w-0 flex-col gap-2 overflow-y-auto pt-2'
      >
        {messages.map((message, idx) => {
          const isLastMessage = idx === messages.length - 1

          return (
            message && (
              <Message
                key={message.id || idx}
                message={message}
                onEditMessage={
                  message.id === editableMessageId ? onEditMessage : undefined
                }
                shouldShowAutoFeedback={
                  shouldShowAutoFeedbackModal && isLastMessage
                }
              />
            )
          )
        })}
        {onChangeStep && !isStreaming && latest?.nextAction && (
          <div className='mb-4 w-full max-w-[95%] min-w-0 px-3 sm:pr-5 sm:pl-15'>
            <NextActionCard
              key={latest.id}
              messageId={latest.id}
              action={latest.nextAction}
              onChangeStep={onChangeStep}
            />
          </div>
        )}
        <div ref={anchorRef} />
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button
          onClick={handleScrollToBottomClick}
          className={cn(
            'absolute bottom-4 z-30 h-10 w-10 rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/90 hover:shadow-xl',
            // Beside the panel, Ask DARE stands in the corner.
            isPanelOpen ? 'right-18' : 'right-4'
          )}
          aria-label='Scroll to bottom'
        >
          <ChevronDown className='mx-auto h-5 w-5' />
        </button>
      )}
    </div>
  )
}

export default MessageList
