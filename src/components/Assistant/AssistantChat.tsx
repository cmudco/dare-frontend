import { Fragment, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SuggestionList } from '@/components/Suggestion/SuggestionList'
import { useAutoScroll } from '@/hooks/useAutoScroll'
import {
  PROJECT_INTRO,
  WHAT_HAPPENED,
  assistantIntroFor,
} from '@/constants/assistant'
import {
  ASSISTANT_CONNECTION_ERROR,
  replyDropped,
  selectAssistant,
  selectIsAnswering,
  selectWaitingHere,
} from '@/redux/assistantSlice'
import { askInChannel } from '@/redux/asyncThunks/askDare'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectChannelNews } from '@/redux/hubSelectors'
import { assistantSocketStop } from '@/redux/middleware/assistantSocketMiddleware'
import {
  isAskedByChat,
  isUnread,
  leadsTo,
  newsListed,
} from '@/redux/notificationSlice'
import { ChannelKind } from '@/redux/types/channel'
import {
  AssistantMessageStatus,
  AssistantRole,
} from '@/utils/constants/assistant'
import { AssistantInput } from './AssistantInput'
import { AssistantMessageBubble } from './AssistantMessageBubble'
import { buildFeed, dayOf } from './feed'
import { FindingCard } from './FindingCard'
import { NewsDeck } from './NewsDeck'
import { NewsLine } from './NewsLine'
import { NextSteps } from './NextSteps'
import { QuestionBubble } from './QuestionBubble'
import { ReportAnswer } from './ReportAnswer'

const STARTERS_SHOWN = 2

/** The open channel: what happened and what was asked, in order, then the cards that
 * need the user, then the message box. */
export function AssistantChat() {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const { containerRef, anchorRef, scrollToBottom, forceScrollToBottom } =
    useAutoScroll()
  const [openLine, setOpenLine] = useState<number | null>(null)
  const {
    channel,
    messages,
    threadId,
    threadStatus,
    connection,
    liveSteps,
    waitingQuestions,
    replyingTo,
    latestAnswer,
    error,
  } = useAppSelector(selectAssistant)
  const { waiting: allWaiting, told } = useAppSelector(selectChannelNews)
  // What the open chat asks is answered there, not on a card that leads to it.
  const waiting = allWaiting.filter(
    (news) => !(isAskedByChat(news) && leadsTo(news, pathname))
  )
  const isAnswering = useAppSelector(selectIsAnswering)
  const waitingHere = useAppSelector(selectWaitingHere)
  const allNews = useAppSelector((state) => state.notification.notifications)

  const feed = useMemo(() => buildFeed(told, messages), [told, messages])
  const quoted = allNews.find(({ id }) => id === replyingTo)
  const deck = waiting.filter(
    ({ id }) => !waitingQuestions.some(({ newsId }) => newsId === id)
  )
  const isToday = channel.kind === ChannelKind.TODAY
  const intro =
    channel.kind === ChannelKind.PROJECT
      ? PROJECT_INTRO
      : assistantIntroFor(pathname)
  const isLoading = threadStatus === 'loading'
  const isWaiting = isAnswering || waitingHere.length > 0
  const problem = connection === 'failed' ? ASSISTANT_CONNECTION_ERROR : error
  const last = messages[messages.length - 1]
  const lastQuestion = messages
    .filter(({ role }) => role === AssistantRole.USER)
    .pop()
  const newest = [...waiting, ...told].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  )[0]
  const ask = (text: string) => dispatch(askInChannel({ text }))

  useEffect(() => {
    dispatch(newsListed(told.filter(isUnread).map(({ id }) => id)))
  }, [told, dispatch])

  // A chat opens at its end, and what the user asks shows; whoever reads further up
  // stays there while more comes in.
  const { text: lastAsked, newsId: lastAskedAbout } =
    waitingHere[waitingHere.length - 1] ?? {}
  useEffect(() => forceScrollToBottom(), [threadId, forceScrollToBottom])
  useEffect(() => {
    if (lastAsked) forceScrollToBottom()
  }, [lastAsked, lastAskedAbout, forceScrollToBottom])
  useEffect(
    () => scrollToBottom('auto'),
    [messages, liveSteps, waiting.length, told.length, scrollToBottom]
  )

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <p role='status' className='sr-only'>
        {newest?.title}
      </p>
      <p role='status' className='sr-only'>
        {isWaiting
          ? 'Ask DARE is answering'
          : last &&
            last.id === latestAnswer?.id &&
            last.status === AssistantMessageStatus.COMPLETED &&
            'Ask DARE has answered'}
      </p>
      <div
        ref={containerRef}
        className='min-h-0 flex-1 overflow-x-hidden overflow-y-auto'
        data-testid='assistant-messages'
      >
        <div className='flex min-h-full flex-col justify-end gap-2.5 px-4 pt-4 pb-3'>
          {feed.map((entry, index) => {
            const day = dayOf(entry.at)
            const isNewDay = index === 0 || dayOf(feed[index - 1].at) !== day
            return (
              <Fragment key={entry.key}>
                {isNewDay && (
                  <p className='mt-2 text-center text-xs font-semibold text-muted-foreground'>
                    {day}
                  </p>
                )}
                {entry.kind === 'news' && (
                  <NewsLine
                    news={entry.news}
                    isOpen={openLine === entry.news.id}
                    onToggle={() =>
                      setOpenLine((open) =>
                        open === entry.news.id ? null : entry.news.id
                      )
                    }
                  />
                )}
                {entry.kind === 'message' && (
                  <AssistantMessageBubble
                    message={entry.message}
                    liveSteps={isAnswering ? liveSteps : []}
                  />
                )}
                {entry.kind === 'finding' && entry.question.news && (
                  <FindingCard
                    newsId={entry.question.news.id}
                    title={entry.question.news.title}
                    answer={entry.answer}
                    liveSteps={isAnswering ? liveSteps : []}
                  />
                )}
              </Fragment>
            )
          })}
          {!isWaiting &&
            lastQuestion &&
            last?.role === AssistantRole.ASSISTANT &&
            last.status !== AssistantMessageStatus.STREAMING && (
              <>
                <NextSteps question={lastQuestion} answer={last} />
                <ReportAnswer
                  topic={lastQuestion.news?.title}
                  question={lastQuestion}
                  answer={last}
                />
              </>
            )}
          {isLoading && (
            <Loader2 className='mx-auto my-4 h-4 w-4 animate-spin text-muted-foreground' />
          )}
          {!isLoading && feed.length + waiting.length === 0 && !isWaiting && (
            <Said>
              {isToday
                ? 'All quiet. When a file, graph or workflow is done, stops or needs you, it shows up here.'
                : intro.title}
            </Said>
          )}
          {deck.length > 0 && !isLoading && (
            <>
              <Said>
                {deck.length === 1
                  ? 'One thing needs you.'
                  : `${deck.length} things need you.`}
              </Said>
              <NewsDeck waiting={deck} />
            </>
          )}
          {waitingHere.map(({ text, newsId }, index) => {
            const about = allNews.find(({ id }) => id === newsId)
            return about && text === WHAT_HAPPENED ? (
              <FindingCard
                key={index}
                newsId={about.id}
                title={about.title}
                answer={undefined}
                liveSteps={[]}
              />
            ) : (
              <Fragment key={index}>
                <QuestionBubble text={text} quote={about?.title} />
                <p className='text-shimmer w-fit text-sm'>Thinking…</p>
              </Fragment>
            )
          })}
          <div ref={anchorRef} />
        </div>
      </div>

      {isToday && (
        <SuggestionList
          folded={feed.length + waiting.length > 0 || isWaiting}
        />
      )}

      <div className='px-3.5 pt-2 pb-3'>
        {problem && (
          <p role='alert' className='mb-2 text-xs text-destructive'>
            {problem}
          </p>
        )}
        {messages.length + waiting.length === 0 && !isWaiting && !isLoading && (
          <div className='mb-2.5 flex flex-wrap gap-1.5'>
            {intro.suggestions.slice(0, STARTERS_SHOWN).map((question) => (
              <Button
                key={question}
                variant='outline'
                size='sm'
                className='h-8 rounded-full px-3 text-xs font-normal'
                onClick={() => ask(question)}
              >
                {question}
              </Button>
            ))}
          </div>
        )}
        <AssistantInput
          placeholder={quoted ? 'Reply…' : 'Message Ask DARE'}
          onSubmit={(text) =>
            dispatch(askInChannel({ text, newsId: replyingTo ?? undefined }))
          }
          onStop={
            isAnswering ? () => dispatch(assistantSocketStop()) : undefined
          }
          focusKey={`${threadId}-${replyingTo}`}
          quote={
            quoted && {
              title: quoted.title,
              onDrop: () => dispatch(replyDropped()),
            }
          }
        />
      </div>
    </div>
  )
}

/** A short line of Ask DARE's own, not part of the chat. */
const Said = ({ children }: { children: React.ReactNode }) => (
  <p className='mt-1 w-fit max-w-[92%] rounded-3xl rounded-bl-lg bg-muted px-4 py-2.5 text-sm'>
    {children}
  </p>
)
