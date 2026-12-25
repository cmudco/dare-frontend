import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUp, Loader2, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AssistantMessageStatus } from '@/utils/constants/assistant'
import { SuggestionList } from '@/components/Suggestion/SuggestionList'
import { assistantIntroFor } from '@/constants/assistant'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { answerSuggestion } from '@/redux/asyncThunks/suggestion'
import { SuggestionAnswer } from '@/utils/constants/suggestion'
import {
  assistantQuestionDropped,
  selectAssistant,
  selectAssistantLimitReached,
} from '@/redux/assistantSlice'
import {
  assistantSocketSend,
  assistantSocketStop,
} from '@/redux/middleware/assistantSocketMiddleware'
import { AssistantMessageBubble } from './AssistantMessageBubble'

export function AssistantChat() {
  const dispatch = useAppDispatch()
  const location = useLocation()
  const [draft, setDraft] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const {
    messages,
    usage,
    threadStatus,
    connection,
    isAnswering,
    liveSteps,
    pendingQuestion,
    error,
  } = useAppSelector(selectAssistant)
  const limitReached = useAppSelector(selectAssistantLimitReached)
  const isLoading = threadStatus === 'loading'
  const intro = assistantIntroFor(location.pathname)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages, liveSteps])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // The question can be asked before this panel, and its socket, exist.
  const ready =
    connection === 'connected' && threadStatus === 'succeeded' && !isAnswering
  useEffect(() => {
    if (!pendingQuestion || !ready) return
    // The input says why; sending it tomorrow would come out of nowhere.
    if (limitReached) {
      dispatch(assistantQuestionDropped())
      return
    }
    const { text, suggestion } = pendingQuestion
    dispatch(assistantSocketSend({ message: text, path: location.pathname }))
    if (suggestion)
      dispatch(
        answerSuggestion({ suggestion, answer: SuggestionAnswer.ACCEPTED })
      )
  }, [pendingQuestion, ready, limitReached, location.pathname, dispatch])

  const submit = (text: string) => {
    if (!text.trim() || isAnswering || limitReached) return
    dispatch(assistantSocketSend({ message: text, path: location.pathname }))
    setDraft('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit(draft)
    }
  }

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <div
        ref={scrollRef}
        className='min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3'
        data-testid='assistant-messages'
      >
        {isLoading && messages.length === 0 && (
          <div className='flex justify-center py-8'>
            <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />
          </div>
        )}
        {!isLoading && messages.length === 0 && (
          <div className='flex flex-col items-start gap-3 py-2'>
            <div>
              <p className='text-sm font-medium text-foreground'>
                {intro.title}
              </p>
              <p className='mt-0.5 text-xs text-muted-foreground'>
                Ask about DARE, or about your own usage, files, chats and
                projects.
              </p>
            </div>
            <div className='flex flex-col items-start gap-1.5'>
              {intro.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type='button'
                  onClick={() => submit(suggestion)}
                  className='rounded-lg border border-border px-3 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-muted'
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((message) => (
          <AssistantMessageBubble
            key={message.id}
            message={message}
            liveSteps={liveSteps}
          />
        ))}
        {isAnswering &&
          messages[messages.length - 1]?.status !==
            AssistantMessageStatus.STREAMING && (
            <div className='flex items-center gap-2 text-xs text-muted-foreground'>
              <Loader2 className='h-3 w-3 animate-spin' />
              Thinking…
            </div>
          )}
      </div>

      {!isAnswering && !isLoading && (
        <SuggestionList folded={messages.length > 0} />
      )}

      <div className='border-t border-border p-3'>
        {error && <p className='mb-2 text-xs text-destructive'>{error}</p>}
        <div className='flex items-end gap-2 rounded-xl border border-border bg-background px-3 py-2 focus-within:ring-1 focus-within:ring-ring'>
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={4000}
            disabled={limitReached}
            placeholder={
              limitReached
                ? "You've reached today's limit"
                : 'Ask about DARE or this page…'
            }
            aria-label='Ask the DARE assistant'
            className='[field-sizing:content] max-h-32 min-h-[24px] flex-1 resize-none bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground'
          />
          {isAnswering ? (
            <Button
              type='button'
              size='icon'
              variant='secondary'
              className='h-7 w-7 shrink-0 rounded-full'
              onClick={() => dispatch(assistantSocketStop())}
              aria-label='Stop answering'
            >
              <Square className='h-3 w-3' />
            </Button>
          ) : (
            <Button
              type='button'
              size='icon'
              className='h-7 w-7 shrink-0 rounded-full'
              onClick={() => submit(draft)}
              disabled={!draft.trim() || limitReached}
              aria-label='Send question'
            >
              <ArrowUp className='h-3.5 w-3.5' />
            </Button>
          )}
        </div>
        {usage && (
          <p className='mt-1.5 text-right text-[11px] text-muted-foreground'>
            {usage.usedToday}/{usage.dailyLimit} questions today
          </p>
        )}
      </div>
    </div>
  )
}
