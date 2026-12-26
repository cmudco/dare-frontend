import { createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit'
import {
  AssistantMessageStatus,
  AssistantStepStatus,
  ProposalCommand,
  START_PAGE_TOUR_TOOL,
} from '@/utils/constants/assistant'
import type {
  AssistantEvent,
  AssistantMessage,
  AssistantThread,
  AssistantThreadSummary,
  AssistantUsage,
} from '@/schemas/assistantSocket'
import type { Suggestion } from '@/schemas/suggestion'
import type { RootState } from './store'
import {
  fetchAssistantHistory,
  fetchAssistantThread,
  openAssistantThread,
  openNewsThread,
  runProposalCommand,
  startAssistantThread,
} from './asyncThunks/assistant'
import { prepareSuggestion } from './asyncThunks/suggestion'
import { userLogout } from './asyncThunks/user'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

/** A tool call in the answer being streamed, keyed by its tool-call id. */
export interface AssistantLiveStep {
  id: string
  name: string
  status: AssistantStepStatus
  arguments: Record<string, unknown>
}
type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'failed'

/** A tour the assistant asked for, by the assistant's page key. */
export interface AssistantTourRequest {
  page: string
}

export interface QueuedQuestion {
  text: string
  /** Counts as answered only when its question is really sent. */
  suggestion: Suggestion | null
}

interface AssistantState {
  threadId: number | null
  /** The news the open thread is about. */
  newsId: number | null
  /** The latest request for a thread; an earlier one that answers late is stale. */
  threadRequest: string | null
  messages: AssistantMessage[]
  usage: AssistantUsage | null
  threadStatus: RequestStatus
  /** Past conversations for the history menu, refreshed each time it opens. */
  history: AssistantThreadSummary[]
  historyStatus: RequestStatus
  connection: ConnectionStatus
  /** The chat an answer is under way in; there is one at a time. */
  answeringThreadId: number | null
  liveSteps: AssistantLiveStep[]
  /** The proposal command in flight; actionId null when it covers every action. */
  busyProposal: {
    proposalId: number
    command: ProposalCommand
    actionId: string | null
  } | null
  pendingTour: AssistantTourRequest | null
  /** Asked from elsewhere in the app; sent once the panel is connected. */
  pendingQuestion: QueuedQuestion | null
  error: string | null
}

const initialState: AssistantState = {
  threadId: null,
  newsId: null,
  threadRequest: null,
  messages: [],
  usage: null,
  threadStatus: 'idle',
  history: [],
  historyStatus: 'idle',
  connection: 'disconnected',
  answeringThreadId: null,
  liveSteps: [],
  busyProposal: null,
  pendingTour: null,
  pendingQuestion: null,
  error: null,
}

export const ASSISTANT_CONNECTION_ERROR =
  'Could not reach the assistant. Please try again.'

/** The tour a finished reply opened, if it called start_page_tour. */
export const tourRequestOf = (
  message: AssistantMessage
): AssistantTourRequest | null => {
  const call = message.toolCalls
    .filter(
      (item) =>
        item.name === START_PAGE_TOUR_TOOL &&
        item.status === AssistantStepStatus.COMPLETED
    )
    .pop()
  const page = call?.arguments.page
  return typeof page === 'string' && page ? { page } : null
}

/** A message of a chat the user has left is saved there and not shown here. */
const upsert = (state: AssistantState, message: AssistantMessage) => {
  if (message.threadId !== state.threadId) return
  const index = state.messages.findIndex((item) => item.id === message.id)
  if (index === -1) {
    state.messages.push(message)
  } else {
    state.messages[index] = message
  }
}

/** An answer ends with its connection: nothing more of it will arrive. */
const endCutOffAnswer = (state: AssistantState) => {
  state.answeringThreadId = null
  state.liveSteps = []
  for (const message of state.messages)
    if (message.status === AssistantMessageStatus.STREAMING)
      message.status = AssistantMessageStatus.FAILED
}

/** Show a thread from the server as the current conversation. */
const loadThread = (state: AssistantState, thread: AssistantThread) => {
  state.threadId = thread.id
  state.newsId = thread.notificationId
  state.messages = thread.messages
  state.usage = thread.usage
  state.error = null
  // Saved as cut off until it ends, but this tab is still receiving it.
  const last = state.messages[state.messages.length - 1]
  if (
    last?.status === AssistantMessageStatus.FAILED &&
    thread.id === state.answeringThreadId
  )
    last.status = AssistantMessageStatus.STREAMING
}

const assistantSlice = createSlice({
  name: 'assistant',
  initialState,
  reducers: {
    assistantConnecting(state) {
      state.connection = 'connecting'
    },
    assistantConnected(state) {
      state.connection = 'connected'
      state.error = null
    },
    assistantConnectionFailed(state) {
      state.connection = 'failed'
      state.pendingQuestion = null
      endCutOffAnswer(state)
      state.error = ASSISTANT_CONNECTION_ERROR
    },
    assistantDisconnected(state) {
      state.connection = 'disconnected'
      endCutOffAnswer(state)
    },
    assistantQuestionQueued(state, action: PayloadAction<QueuedQuestion>) {
      state.pendingQuestion = action.payload
    },
    assistantQuestionDropped(state) {
      state.pendingQuestion = null
    },
    assistantSendRequested(state, action: PayloadAction<number>) {
      state.answeringThreadId = action.payload
      state.pendingQuestion = null
      state.error = null
    },
    assistantSendRejected(state, action: PayloadAction<string>) {
      state.answeringThreadId = null
      state.error = action.payload
    },
    assistantTourRequested(state, action: PayloadAction<AssistantTourRequest>) {
      state.pendingTour = action.payload
    },
    assistantTourHandled(state) {
      state.pendingTour = null
    },
    assistantEventReceived(state, action: PayloadAction<AssistantEvent>) {
      const event = action.payload
      switch (event.type) {
        case 'assistant_turn_started': {
          const isNewTurn = !state.messages.some(
            (item) => item.id === event.question.id
          )
          upsert(state, event.question)
          upsert(state, event.reply)
          if (isNewTurn) {
            state.liveSteps = []
            if (state.usage) state.usage.usedToday += 1
          }
          break
        }
        case 'assistant_stream': {
          const reply = state.messages.find(
            (item) => item.id === event.messageId
          )
          // A late chunk must not overwrite the persisted final reply.
          if (reply?.status === AssistantMessageStatus.STREAMING)
            reply.content = event.content
          break
        }
        case 'tool_call_pending':
          if (!state.liveSteps.some((step) => step.id === event.toolCallId)) {
            state.liveSteps.push({
              id: event.toolCallId,
              name: event.toolName,
              status: AssistantStepStatus.RUNNING,
              arguments: {},
            })
          }
          break
        case 'tool_call_executing': {
          const step = state.liveSteps.find(
            (item) => item.id === event.toolCallId
          )
          if (step) {
            step.arguments = event.arguments
          } else {
            state.liveSteps.push({
              id: event.toolCallId,
              name: event.toolName,
              status: AssistantStepStatus.RUNNING,
              arguments: event.arguments,
            })
          }
          break
        }
        case 'tool_call_result': {
          const step = state.liveSteps.find(
            (item) => item.id === event.toolCallId
          )
          if (step) step.status = event.status
          break
        }
        case 'assistant_message': {
          state.liveSteps = []
          state.answeringThreadId = null
          // Only the reply finishing opens its tour, never a repeated event.
          const wasStreaming =
            state.messages.find((item) => item.id === event.message.id)
              ?.status === AssistantMessageStatus.STREAMING
          upsert(state, event.message)
          const tour = tourRequestOf(event.message)
          if (
            tour &&
            wasStreaming &&
            event.message.status === AssistantMessageStatus.COMPLETED
          )
            state.pendingTour = tour
          break
        }
        case 'assistant_error':
          state.error = event.message
          state.liveSteps = []
          state.answeringThreadId = null
          break
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAssistantHistory.pending, (state) => {
        state.historyStatus = 'loading'
      })
      .addCase(fetchAssistantHistory.fulfilled, (state, action) => {
        state.historyStatus = 'succeeded'
        state.history = action.payload
      })
      .addCase(fetchAssistantHistory.rejected, (state) => {
        state.historyStatus = 'failed'
      })
      .addCase(runProposalCommand.pending, (state, action) => {
        state.busyProposal = {
          proposalId: action.meta.arg.proposalId,
          command: action.meta.arg.command,
          actionId: action.meta.arg.actionId ?? null,
        }
        state.error = null
      })
      .addCase(runProposalCommand.fulfilled, (state, action) => {
        state.busyProposal = null
        for (const message of state.messages) {
          const index = message.proposals.findIndex(
            (proposal) => proposal.id === action.payload.id
          )
          if (index !== -1) message.proposals[index] = action.payload
        }
      })
      .addCase(runProposalCommand.rejected, (state) => {
        state.busyProposal = null
        state.error = 'Could not make that change. Please try again.'
      })
      .addCase(prepareSuggestion.fulfilled, (state, action) => {
        upsert(state, action.payload)
      })
      .addCase(userLogout.pending, () => initialState)
      .addMatcher(
        isAnyOf(
          fetchAssistantThread.pending,
          startAssistantThread.pending,
          openAssistantThread.pending,
          openNewsThread.pending
        ),
        (state, action) => {
          state.threadRequest = action.meta.requestId
          state.threadStatus = 'loading'
          // What waited to be asked belongs to the chat it was asked in.
          state.pendingQuestion = null
          state.threadId = null
          state.newsId = null
          state.messages = []
        }
      )
      .addMatcher(
        isAnyOf(
          fetchAssistantThread.fulfilled,
          startAssistantThread.fulfilled,
          openAssistantThread.fulfilled,
          openNewsThread.fulfilled
        ),
        (state, action) => {
          if (state.threadRequest !== action.meta.requestId) return
          state.threadStatus = 'succeeded'
          loadThread(state, action.payload)
        }
      )
      .addMatcher(
        isAnyOf(
          fetchAssistantThread.rejected,
          startAssistantThread.rejected,
          openAssistantThread.rejected,
          openNewsThread.rejected
        ),
        (state, action) => {
          if (state.threadRequest !== action.meta.requestId) return
          state.threadStatus = 'failed'
          state.pendingQuestion = null
          state.error = ASSISTANT_CONNECTION_ERROR
        }
      )
  },
})

export const {
  assistantTourRequested,
  assistantTourHandled,
  assistantConnecting,
  assistantConnected,
  assistantConnectionFailed,
  assistantDisconnected,
  assistantQuestionQueued,
  assistantQuestionDropped,
  assistantSendRequested,
  assistantSendRejected,
  assistantEventReceived,
} = assistantSlice.actions

export const selectAssistant = (state: RootState) => state.assistant
/** An answer is under way in the chat on screen. */
export const selectIsAnswering = ({ assistant }: RootState) =>
  assistant.threadId !== null &&
  assistant.threadId === assistant.answeringThreadId
export const selectAssistantLimitReached = (state: RootState) =>
  !!state.assistant.usage &&
  state.assistant.usage.usedToday >= state.assistant.usage.dailyLimit

export default assistantSlice.reducer
