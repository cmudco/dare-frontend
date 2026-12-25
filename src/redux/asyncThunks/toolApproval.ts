import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  socketRespondToolApproval,
  type SocketFailure,
  type ToolCallAnswer,
} from '../middleware/socketMiddleware'
import type { AppDispatch, RootState } from '../store'

export interface ToolApprovalAnswers {
  messageId: number
  answers: ToolCallAnswer[]
}

/** Answers the waiting tool calls of one step; resolves to the chat they were in. */
export const answerToolApprovals = createAsyncThunk<
  string,
  ToolApprovalAnswers,
  { dispatch: AppDispatch; state: RootState; rejectValue: string }
>(
  'socket/answerToolApprovals',
  async ({ messageId, answers }, { dispatch, getState, rejectWithValue }) => {
    const { activeConversation } = getState().conversation
    if (!activeConversation) return rejectWithValue('No active conversation')
    const { conversationId } = activeConversation
    // The middleware answers this action with the server's verdict.
    const failure = await (dispatch(
      socketRespondToolApproval({ conversationId, messageId, answers })
    ) as unknown as Promise<SocketFailure>)
    return failure ? rejectWithValue(failure) : conversationId
  }
)
