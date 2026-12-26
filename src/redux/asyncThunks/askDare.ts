import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit'
import {
  assistantQuestionQueued,
  type QueuedQuestion,
} from '@/redux/assistantSlice'
import { feedbackTabChanged } from '@/redux/feedbackSlice'
import { assistantSocketConnect } from '@/redux/middleware/assistantSocketMiddleware'
import { isProblem } from '@/redux/notificationSlice'
import type { RootState } from '@/redux/store'
import { HelpTab } from '@/redux/types/feedback'
import { hasSession } from '@/utils/authTokens'
import {
  fetchAssistantThread,
  openNewsThread,
  startAssistantThread,
} from './assistant'

type AppThunk<Result = void> = ThunkAction<
  Result,
  RootState,
  unknown,
  UnknownAction
>

/** Loads the thread and opens the socket, or retries either after a failure. */
export const prepareAssistant = (): AppThunk => (dispatch, getState) => {
  const { threadStatus, connection } = getState().assistant
  if (threadStatus === 'idle' || threadStatus === 'failed')
    dispatch(fetchAssistantThread())
  if (
    hasSession() &&
    (connection === 'disconnected' || connection === 'failed')
  )
    dispatch(assistantSocketConnect())
}

/** Shows the open chat, whatever the sidebar showed before. */
export const showChat = () => feedbackTabChanged(HelpTab.ASSISTANT)

/** Asks in the open chat as soon as that is loaded, connected and free. */
export const askInChat =
  (question: QueuedQuestion): AppThunk =>
  (dispatch) => {
    dispatch(prepareAssistant())
    dispatch(assistantQuestionQueued(question))
  }

/** A new topic gets a chat of its own. */
export const startChat = (): AppThunk<Promise<unknown>> => (dispatch) => {
  const started = dispatch(startAssistantThread())
  dispatch(showChat())
  return started
}

/** Asks in a new chat. */
export const askDare =
  (question: QueuedQuestion): AppThunk =>
  (dispatch) => {
    void dispatch(startChat())
    dispatch(askInChat(question))
  }

/**
 * Opens the chat about a piece of news. A problem is asked about at once, unless
 * that was done already; anything else waits for the user to choose.
 */
export const openNews =
  (id: number): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    const opening = dispatch(openNewsThread(id))
    dispatch(showChat())
    const opened = await opening
    const { assistant, notification } = getState()
    const news = notification.notifications.find((item) => item.id === id)
    if (!openNewsThread.fulfilled.match(opened) || assistant.newsId !== id)
      return
    const isAsked = opened.payload.messages.some(
      ({ createdAt }) => news && new Date(createdAt) > new Date(news.createdAt)
    )
    if (news && isProblem(news) && !isAsked)
      dispatch(
        askInChat({
          text: 'What happened, and what can I do?',
          suggestion: null,
        })
      )
  }

// A list of many refused files must still fit in one question.
const QUOTED_MESSAGE_LENGTH = 1500

/** Any error the app shows can be asked about: finding the cause is its job. */
export const askAboutMessage = (message: string): AppThunk =>
  askDare({
    text: `What does this message mean, and what can I do?\n\n${message.slice(0, QUOTED_MESSAGE_LENGTH)}`,
    suggestion: null,
  })
