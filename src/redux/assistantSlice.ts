import {
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit'
import {
  AssistantMessageStatus,
  AssistantStepStatus,
  changesData,
  type ProposalCommand,
  OFFER_NEXT_STEPS_TOOL,
  START_PAGE_TOUR_TOOL,
} from '@/utils/constants/assistant'
import {
  NextStepsSchema,
  type AssistantChat,
  type AssistantEvent,
  type AssistantMessage,
  type AssistantThread,
  type AssistantUsage,
  type NextStep,
} from '@/schemas/assistantSocket'
import type { Suggestion } from '@/schemas/suggestion'
import type { ToolArguments } from '@/schemas/toolCalls'
import type { RootState } from './store'
import {
  fetchAssistantChats,
  openChannel,
  reloadThread,
  runProposalCommand,
} from './asyncThunks/assistant'
import { prepareSuggestion } from './asyncThunks/suggestion'
import { ChannelKind, TODAY, type Channel } from './types/channel'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

/** A tool call in the answer being streamed, keyed by its tool-call id. */
export interface AssistantLiveStep {
  id: string
  name: string
  status: AssistantStepStatus
  arguments: ToolArguments
}
type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'failed'

/** A tour the assistant asked for, by the assistant's page key. */
export interface AssistantTourRequest {
  page: string
}

export interface QueuedQuestion {
  text: string
  /** Counts as answered only when its question is really sent. */
  suggestion?: Suggestion
  /** The news it is about. */
  newsId?: number
  /** The page it is about. */
  path: string
}

export interface WaitingQuestion extends QueuedQuestion {
  /** The chat it was asked in; null while that is still being opened. */
  threadId: number | null
  /** The request that opens that chat. */
  threadRequest: string | null
  /** On its way, until the server says that the answer has begun. */
  isSent: boolean
}

interface AssistantState {
  channel: Channel
  /** The open channel's thread, once it is there. */
  threadId: number | null
  /** The latest request for a thread; an earlier one that answers late is stale. */
  threadRequest: string | null
  messages: AssistantMessage[]
  usage: AssistantUsage | null
  threadStatus: RequestStatus
  /** The conversations besides Today, newest first. */
  chats: AssistantChat[]
  connection: ConnectionStatus
  /** The chat an answer is under way in; there is one at a time. */
  answeringThreadId: number | null
  liveSteps: AssistantLiveStep[]
  /** The commands in flight, by proposal; actionId null when one covers every action. */
  busyProposals: Record<
    number,
    { command: ProposalCommand; actionId: string | null } | undefined
  >
  pendingTour: AssistantTourRequest | null
  /** Asked and not answered yet, oldest first: one answer is written at a time. */
  waitingQuestions: WaitingQuestion[]
  /** The last answer that ended, for a chat that was being opened as it did. */
  latestAnswer: AssistantMessage | null
  /** The news the next message is about. */
  replyingTo: number | null
  /** Next steps the user said no to, by answer and request. */
  declinedOffers: string[]
  /** Grows with every change Ask DARE made, for pages that load their own list. */
  changesMade: number
  error: string | null
}

const initialState: AssistantState = {
  channel: TODAY,
  threadId: null,
  threadRequest: null,
  messages: [],
  usage: null,
  threadStatus: 'idle',
  chats: [],
  connection: 'disconnected',
  answeringThreadId: null,
  liveSteps: [],
  busyProposals: {},
  pendingTour: null,
  waitingQuestions: [],
  latestAnswer: null,
  replyingTo: null,
  declinedOffers: [],
  changesMade: 0,
  error: null,
}

export const ASSISTANT_CONNECTION_ERROR =
  'Could not reach the assistant. Please try again.'

/** What a finished reply last passed to a tool that only tells the app something. */
const toldBy = (message: AssistantMessage, tool: string) =>
  message.toolCalls
    .filter(
      ({ name, status }) =>
        name === tool && status === AssistantStepStatus.COMPLETED
    )
    .pop()?.arguments

/** The next steps a finished reply offers, if it called offer_next_steps. */
export const nextStepsOf = (message: AssistantMessage): NextStep[] =>
  message.status === AssistantMessageStatus.COMPLETED
    ? (NextStepsSchema.safeParse(toldBy(message, OFFER_NEXT_STEPS_TOOL)).data
        ?.steps ?? [])
    : []

/** The tour a finished reply opened, if it called start_page_tour. */
export const tourRequestOf = (
  message: AssistantMessage
): AssistantTourRequest | null => {
  const page = toldBy(message, START_PAGE_TOUR_TOOL)?.page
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

/** The question on its way has arrived, or never will. */
const dropSent = (state: AssistantState) => {
  state.waitingQuestions = state.waitingQuestions.filter(
    ({ isSent }) => !isSent
  )
}

/** Their chat is there, also when the user has gone on to another one meanwhile. */
const placeQuestions = (
  state: AssistantState,
  request: string,
  threadId: number
) => {
  for (const question of state.waitingQuestions)
    if (question.threadRequest === request) question.threadId ??= threadId
}

/** Questions for a chat that is not going to be opened after all. */
const dropUnplaced = (state: AssistantState, request: string) => {
  state.waitingQuestions = state.waitingQuestions.filter(
    ({ threadId, threadRequest }) =>
      threadId !== null || threadRequest !== request
  )
}

/** An answer ends with its connection: nothing more of it will arrive. */
const endCutOffAnswer = (state: AssistantState) => {
  dropSent(state)
  // Another tab may be receiving one in the chat on screen.
  if (state.threadId === state.answeringThreadId)
    for (const message of state.messages)
      if (message.status === AssistantMessageStatus.STREAMING)
        message.status = AssistantMessageStatus.FAILED
  state.answeringThreadId = null
  state.liveSteps = []
}

/** Show a thread from the server as the open channel. */
const loadThread = (state: AssistantState, thread: AssistantThread) => {
  state.threadId = thread.id
  if (state.channel.kind === ChannelKind.CHAT) state.channel.id = thread.id
  state.messages = thread.messages
  state.usage = thread.usage
  state.error = null
  // It may have ended while the thread was on its way.
  const last = state.messages[state.messages.length - 1]
  if (
    last?.status === AssistantMessageStatus.STREAMING &&
    last.id === state.latestAnswer?.id
  )
    upsert(state, state.latestAnswer)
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
      endCutOffAnswer(state)
      state.waitingQuestions = []
      state.error = ASSISTANT_CONNECTION_ERROR
    },
    assistantDisconnected(state) {
      state.connection = 'disconnected'
      endCutOffAnswer(state)
    },
    assistantQuestionQueued(state, action: PayloadAction<QueuedQuestion>) {
      state.waitingQuestions.push({
        ...action.payload,
        threadId: state.threadId,
        threadRequest: state.threadRequest,
        isSent: false,
      })
      state.replyingTo = null
    },
    offerDeclined(state, action: PayloadAction<string>) {
      state.declinedOffers.push(action.payload)
    },
    replyStarted(state, action: PayloadAction<number>) {
      state.replyingTo = action.payload
    },
    replyDropped(state) {
      state.replyingTo = null
    },
    assistantQuestionsDropped(state) {
      state.waitingQuestions = []
    },
    assistantSendRequested(state, action: PayloadAction<number>) {
      state.answeringThreadId = action.payload
      state.waitingQuestions[0].isSent = true
      state.error = null
    },
    assistantSendRejected(state, action: PayloadAction<string>) {
      state.answeringThreadId = null
      dropSent(state)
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
          dropSent(state)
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
          state.latestAnswer = event.message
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
          endCutOffAnswer(state)
          break
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAssistantChats.fulfilled, (state, action) => {
        state.chats = action.payload
      })
      .addCase(openChannel.pending, (state, action) => {
        state.threadRequest = action.meta.requestId
        state.threadStatus = 'loading'
        state.replyingTo = null
        state.channel = action.meta.arg
        state.threadId = null
        state.messages = []
      })
      .addCase(openChannel.fulfilled, (state, action) => {
        placeQuestions(state, action.meta.requestId, action.payload.id)
        if (state.threadRequest !== action.meta.requestId) return
        state.threadStatus = 'succeeded'
        loadThread(state, action.payload)
      })
      .addCase(openChannel.rejected, (state, action) => {
        dropUnplaced(state, action.meta.requestId)
        if (state.threadRequest !== action.meta.requestId) return
        state.threadStatus = 'failed'
        state.error = ASSISTANT_CONNECTION_ERROR
      })
      .addCase(reloadThread.fulfilled, (state, { payload }) => {
        if (
          payload.id === state.threadId &&
          payload.id !== state.answeringThreadId
        )
          state.messages = payload.messages
      })
      .addCase(runProposalCommand.pending, (state, { meta }) => {
        const { proposalId, command, actionId = null } = meta.arg
        state.busyProposals[proposalId] = { command, actionId }
        state.error = null
      })
      .addCase(runProposalCommand.fulfilled, (state, action) => {
        const { proposalId, command } = action.meta.arg
        delete state.busyProposals[proposalId]
        if (changesData(command)) state.changesMade += 1
        for (const message of state.messages) {
          const index = message.proposals.findIndex(
            (proposal) => proposal.id === action.payload.id
          )
          if (index !== -1) message.proposals[index] = action.payload
        }
      })
      .addCase(runProposalCommand.rejected, (state, { meta }) => {
        delete state.busyProposals[meta.arg.proposalId]
        state.error = 'Could not make that change. Please try again.'
      })
      .addCase(prepareSuggestion.fulfilled, (state, action) => {
        upsert(state, action.payload)
      })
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
  assistantQuestionsDropped,
  offerDeclined,
  replyStarted,
  replyDropped,
  assistantSendRequested,
  assistantSendRejected,
  assistantEventReceived,
} = assistantSlice.actions

export const selectAssistant = (state: RootState) => state.assistant
/** An answer is under way in the chat on screen. */
export const selectIsAnswering = ({ assistant }: RootState) =>
  assistant.threadId !== null &&
  assistant.threadId === assistant.answeringThreadId
/** Asked in the chat on screen and not answered yet. */
export const selectWaitingHere = createSelector(
  (state: RootState) => state.assistant.waitingQuestions,
  (state: RootState) => state.assistant.threadId,
  (state: RootState) => state.assistant.threadRequest,
  (questions, threadId, request) =>
    questions.filter((question) =>
      threadId === null
        ? question.threadId === null && question.threadRequest === request
        : question.threadId === threadId
    )
)
export const selectAssistantLimitReached = (state: RootState) =>
  !!state.assistant.usage &&
  state.assistant.usage.usedToday >= state.assistant.usage.dailyLimit

export default assistantSlice.reducer
