import { createAsyncThunk } from '@reduxjs/toolkit'
import type { ToolApprovalDecision } from '@/utils/constants/interactionMode'
import {
  socketRespondToolApproval,
  type SocketFailure,
} from '../middleware/socketMiddleware'
import type { AppDispatch, RootState } from '../store'

export interface ToolApprovalAnswer {
  messageId: number
  toolCallId: string
  toolName: string
  decision: ToolApprovalDecision
}

/** Answers a waiting tool call; resolves to the chat it was in. */
export const answerToolApproval = createAsyncThunk<
  string,
  ToolApprovalAnswer,
  { dispatch: AppDispatch; state: RootState; rejectValue: string }
>(
  'socket/answerToolApproval',
  async (
    { messageId, toolCallId, decision },
    { dispatch, getState, rejectWithValue }
  ) => {
    const { activeConversation } = getState().conversation
    if (!activeConversation) return rejectWithValue('No active conversation')
    const { conversationId } = activeConversation
    // The middleware answers this action with the server's verdict.
    const failure = await (dispatch(
      socketRespondToolApproval({
        conversationId,
        messageId,
        toolCallId,
        decision,
      })
    ) as unknown as Promise<SocketFailure>)
    return failure ? rejectWithValue(failure) : conversationId
  }
)
