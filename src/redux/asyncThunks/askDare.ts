import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit'
import { feedbackTabChanged, openFeedback } from '@/redux/feedbackSlice'
import { assistantSocketConnect } from '@/redux/middleware/assistantSocketMiddleware'
import type { RootState } from '@/redux/store'
import { HelpTab } from '@/redux/types/feedback'
import { hasSession } from '@/utils/authTokens'
import { fetchAssistantThread } from './assistant'

type AppThunk = ThunkAction<void, RootState, unknown, UnknownAction>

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

/** Shows Ask DARE, whichever tab the help panel was left on. */
export const openAskDare = (): AppThunk => (dispatch) => {
  dispatch(feedbackTabChanged(HelpTab.ASSISTANT))
  dispatch(openFeedback())
  dispatch(prepareAssistant())
}
