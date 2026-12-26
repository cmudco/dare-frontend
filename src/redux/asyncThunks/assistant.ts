import { createAsyncThunk } from '@reduxjs/toolkit'
import { ProposalCommand, ProposalStatus } from '@/utils/constants/assistant'
import {
  getAssistantChatsAPI,
  openChannelAPI,
  runProposalCommandAPI,
} from '@/api/assistant'
import { getConversationAPI } from '@/api/conversation'
import type {
  AssistantChat,
  AssistantMessage,
  AssistantProposal,
  AssistantThread,
} from '@/schemas/assistantSocket'
import type { ProjectState } from '../projectSlice'
import type { Channel } from '../types/channel'
import type { Conversation, ConversationState } from '../types/conversation'
import type { RootState } from '../store'
import { getConversations } from './conversation'
import { getDeletedFiles, getFiles, getFolders } from './file'
import { fetchProjectChats, fetchProjects } from './project'
import { getAgents } from './agent'
import { getTags } from './tag'

export const openChannel = createAsyncThunk<
  AssistantThread,
  Channel,
  { rejectValue: string }
>('assistant/openChannel', async (channel, thunkAPI) => {
  try {
    return await openChannelAPI(channel)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const fetchAssistantChats = createAsyncThunk<
  AssistantChat[],
  void,
  { rejectValue: string }
>('assistant/fetchChats', async (_, thunkAPI) => {
  try {
    return await getAssistantChatsAPI()
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export interface ProposalCommandRequest {
  proposalId: number
  command: ProposalCommand
  /** Apply or undo just these actions; omitted means all of them. */
  actionId?: string
  /** Apply only: create_agent action id -> the offered model the user picked. */
  modelChoices?: Record<string, string>
}

/** The slices a refresh reads; the root type would refer back to this file. */
export interface ChangedViewsState {
  project: ProjectState
  conversation: ConversationState
}

/** In Automated mode a reply arrives with its changes already made. */
export const hasAppliedChanges = (message: AssistantMessage) =>
  message.proposals.some(({ status }) => status !== ProposalStatus.PENDING)

/**
 * Files, chats, projects and agents may all have changed; reload their views.
 * Returns the open chat as saved, since the next message sends its own copy.
 */
export const refreshChangedViews = createAsyncThunk<
  Conversation | null,
  void,
  { state: ChangedViewsState }
>('assistant/refreshChangedViews', async (_, { dispatch, getState }) => {
  dispatch(getFiles())
  dispatch(getDeletedFiles())
  dispatch(getFolders())
  dispatch(getTags())
  dispatch(fetchProjects())
  dispatch(getConversations())
  dispatch(getAgents())
  Object.keys(getState().project.chats).forEach((projectId) =>
    dispatch(fetchProjectChats(Number(projectId)))
  )
  const openChat = getState().conversation.activeConversation
  return openChat ? await getConversationAPI(openChat.conversationId) : null
})

export const runProposalCommand = createAsyncThunk<
  AssistantProposal,
  ProposalCommandRequest,
  { state: RootState; rejectValue: string }
>(
  'assistant/runProposalCommand',
  async ({ proposalId, command, actionId, modelChoices }, thunkAPI) => {
    try {
      const proposal = await runProposalCommandAPI(
        proposalId,
        command,
        actionId ? [actionId] : undefined,
        modelChoices
      )
      if (
        command === ProposalCommand.APPLY ||
        command === ProposalCommand.UNDO
      ) {
        thunkAPI.dispatch(refreshChangedViews())
      }
      return proposal
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)
