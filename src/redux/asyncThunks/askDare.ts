import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit'
import {
  assistantQuestionQueued,
  type QueuedQuestion,
} from '@/redux/assistantSlice'
import { hubOpened } from '@/redux/feedbackSlice'
import { selectIsNewsOnScreen } from '@/redux/hubSelectors'
import { assistantSocketConnect } from '@/redux/middleware/assistantSocketMiddleware'
import type { RootState } from '@/redux/store'
import {
  ChannelKind,
  NEW_CHAT,
  TODAY,
  channelKey,
  type Channel,
} from '@/redux/types/channel'
import { HubTab } from '@/redux/types/feedback'
import { WHAT_HAPPENED } from '@/constants/assistant'
import { hasSession } from '@/utils/authTokens'
import { openChannel } from './assistant'

type AppThunk<Result = void> = ThunkAction<
  Result,
  RootState,
  unknown,
  UnknownAction
>

/** Loads the open channel and the socket, or retries either after a failure. */
export const prepareAssistant = (): AppThunk => (dispatch, getState) => {
  const { threadStatus, connection, channel } = getState().assistant
  if (threadStatus === 'idle' || threadStatus === 'failed')
    void dispatch(openChannel(channel))
  if (
    hasSession() &&
    (connection === 'disconnected' || connection === 'failed')
  )
    dispatch(assistantSocketConnect())
}

/** Shows a channel, whatever the sidebar showed before. */
export const showChannel =
  (channel: Channel): AppThunk<Promise<unknown>> =>
  (dispatch, getState) => {
    dispatch(hubOpened(HubTab.CHAT))
    const { channel: open, threadStatus } = getState().assistant
    const isThere =
      channelKey(channel) === channelKey(open) && threadStatus === 'succeeded'
    return isThere
      ? Promise.resolve()
      : Promise.resolve(dispatch(openChannel(channel)))
  }

/** What to ask, about the page the user is on unless it says another. */
type Question = Omit<QueuedQuestion, 'path'> & { path?: string }

/** Asks in the open channel as soon as that is loaded, connected and free. */
export const askInChannel =
  ({ path = window.location.pathname, ...question }: Question): AppThunk =>
  (dispatch) => {
    dispatch(prepareAssistant())
    dispatch(assistantQuestionQueued({ ...question, path }))
  }

/** A new topic gets a chat of its own. */
export const startChat = () => showChannel(NEW_CHAT)

/** Asks in a new chat. */
export const askDare =
  (question: Question): AppThunk =>
  (dispatch) => {
    void dispatch(startChat())
    dispatch(askInChannel(question))
  }

/** Finds out why something stopped, where the user is looking at it. */
export const askWhatHappened =
  (newsId: number): AppThunk =>
  (dispatch, getState) => {
    if (!selectIsNewsOnScreen(getState(), newsId))
      void dispatch(showChannel(TODAY))
    const { waitingQuestions } = getState().assistant
    if (!waitingQuestions.some((question) => question.newsId === newsId))
      dispatch(askInChannel({ text: WHAT_HAPPENED, newsId }))
  }

// A list of many refused files must still fit in one question.
const QUOTED_MESSAGE_LENGTH = 1500

/** Any error the app shows can be asked about: finding the cause is its job. */
export const askAboutMessage = (message: string): AppThunk =>
  askDare({
    text: `What does this message mean, and what can I do?\n\n${message.slice(0, QUOTED_MESSAGE_LENGTH)}`,
  })

/** The Ask DARE button and the bell open on Today, unless a chat is under way. */
export const openHub = (): AppThunk => (dispatch, getState) => {
  const { answeringThreadId, threadId, channel } = getState().assistant
  const isBusy = threadId !== null && threadId === answeringThreadId
  void dispatch(
    showChannel(isBusy && channel.kind !== ChannelKind.TODAY ? channel : TODAY)
  )
}
