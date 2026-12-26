import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import {
  AssistantMessageStatus,
  AssistantRole,
} from '@/utils/constants/assistant'
import { assistantIntroFor } from '@/constants/assistant'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectThreadNews } from '@/redux/hubSelectors'
import {
  ASSISTANT_CONNECTION_ERROR,
  selectAssistant,
  selectIsAnswering,
} from '@/redux/assistantSlice'
import { askInChat } from '@/redux/asyncThunks/askDare'
import { assistantSocketStop } from '@/redux/middleware/assistantSocketMiddleware'
import { AssistantInput } from './AssistantInput'
import { AssistantMessageBubble } from './AssistantMessageBubble'
import { QuestionBubble } from './QuestionBubble'
import { ReportAnswer } from './ReportAnswer'
import { ThreadNews } from './ThreadNews'

const NEWS_INTRO = {
  title: 'What would you like to know?',
  suggestions: ['What can I do with this?', 'What does this mean?'],
}

export function AssistantChat() {
  const dispatch = useAppDispatch()
  const location = useLocation()
  const scrollRef = useRef<HTMLDivElement>(null)
  const {
    messages,
    threadId,
    threadStatus,
    connection,
    liveSteps,
    pendingQuestion,
    error,
  } = useAppSelector(selectAssistant)
  const news = useAppSelector(selectThreadNews)
  const isAnswering = useAppSelector(selectIsAnswering)
  const isLoading = threadStatus === 'loading'
  const intro = news ? NEWS_INTRO : assistantIntroFor(location.pathname)
  const last = messages[messages.length - 1]
  const lastAnswer =
    last?.role === AssistantRole.ASSISTANT &&
    last.status !== AssistantMessageStatus.STREAMING
      ? last
      : undefined
  const lastQuestion = messages
    .filter(({ role }) => role === AssistantRole.USER)
    .pop()

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages, liveSteps, pendingQuestion])

  const submit = (text: string) =>
    dispatch(askInChat({ text, suggestion: null }))

  const isWaiting = isAnswering || pendingQuestion !== null
  const problem = connection === 'failed' ? ASSISTANT_CONNECTION_ERROR : error

  return (
    <div className='flex h-full min-h-0 flex-col'>
      {news && !isLoading && <ThreadNews news={news} />}
      <div
        ref={scrollRef}
        className='min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3'
        data-testid='assistant-messages'
      >
        {isLoading ? (
          <div className='flex justify-center py-8'>
            <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />
          </div>
        ) : (
          <>
            {messages.length === 0 && !isWaiting && (
              <div className='flex flex-col items-start gap-3 py-2'>
                <div>
                  <p className='text-sm font-medium text-foreground'>
                    {intro.title}
                  </p>
                  {!news && (
                    <p className='mt-0.5 text-xs text-muted-foreground'>
                      Ask about DARE, or about your own usage, files, chats and
                      projects.
                    </p>
                  )}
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
            {!isAnswering && lastAnswer && lastQuestion && (
              <ReportAnswer
                topic={news?.title}
                question={lastQuestion}
                answer={lastAnswer}
              />
            )}
            {pendingQuestion && <QuestionBubble text={pendingQuestion.text} />}
            {isWaiting && last?.status !== AssistantMessageStatus.STREAMING && (
              <div className='flex items-center gap-2 text-xs text-muted-foreground'>
                <Loader2 className='h-3 w-3 animate-spin' />
                Thinking…
              </div>
            )}
          </>
        )}
      </div>

      <div className='border-t border-border p-3'>
        {problem && <p className='mb-2 text-xs text-destructive'>{problem}</p>}
        <AssistantInput
          placeholder={
            news ? 'Ask about this…' : 'Ask about DARE or this page…'
          }
          onSubmit={submit}
          onStop={
            isAnswering ? () => dispatch(assistantSocketStop()) : undefined
          }
          focusKey={threadId ?? 'new'}
        />
      </div>
    </div>
  )
}
