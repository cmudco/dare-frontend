import { createAsyncThunk } from '@reduxjs/toolkit'
import { changesData, type ProposalCommand } from '@/utils/constants/assistant'
import {
  getAssistantChatsAPI,
  openChannelAPI,
  runProposalCommandAPI,
} from '@/api/assistant'
import { getConversationAPI } from '@/api/conversation'
import type {
  AssistantChat,
  AssistantProposal,
  AssistantThread,
} from '@/schemas/assistantSocket'
import type { ProjectState } from '../projectSlice'
import { ChannelKind, type Channel } from '../types/channel'
import type { Conversation, ConversationState } from '../types/conversation'
import type { LibraryState } from '../librarySlice'
import type { FileState, MyFile } from '../types/files'
import type { SharedLibrary } from '../types/library'
import type { RootState } from '../store'
import { getConversations } from './conversation'
import { getDeletedFiles, getFiles, getFolders } from './file'
import { fetchProjectChats, fetchProjects } from './project'
import { getAgents } from './agent'
import { getPrompts } from './prompt'
import { getTags } from './tag'
import { getWorkflows } from './workflow'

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

/** Looks again at a chat whose answer is written for another tab. */
export const reloadThread = createAsyncThunk<AssistantThread, number>(
  'assistant/reloadThread',
  (id) => openChannelAPI({ kind: ChannelKind.CHAT, id })
)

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
  /** Apply only: the price the card shows. */
  priceUsd?: number | null
}

/** The slices a refresh reads; the root type would refer back to this file. */
export interface ChangedViewsState {
  files: FileState
  project: ProjectState
  conversation: ConversationState
  library: LibraryState
}

/** The open chat as saved, with what its picked sources are looked up in. */
interface OpenChat {
  conversation: Conversation
  files: MyFile[]
  libraries: SharedLibrary[]
}

/**
 * Anything Ask DARE can change may have changed; reload the views of it.
 * Returns the open chat as saved, since the next message sends its own copy.
 */
export const refreshChangedViews = createAsyncThunk<
  OpenChat | null,
  void,
  { state: ChangedViewsState }
>('assistant/refreshChangedViews', async (_, { dispatch, getState }) => {
  const loadingFiles = dispatch(getFiles())
  dispatch(getDeletedFiles())
  dispatch(getFolders())
  dispatch(getTags())
  dispatch(fetchProjects())
  dispatch(getConversations())
  dispatch(getAgents())
  dispatch(getPrompts())
  dispatch(getWorkflows())
  // The channel of a deleted project goes on as a chat.
  dispatch(fetchAssistantChats())
  Object.keys(getState().project.chats).forEach((projectId) =>
    dispatch(fetchProjectChats(Number(projectId)))
  )
  const openChat = getState().conversation.activeConversation
  if (!openChat) return null
  const [conversation] = await Promise.all([
    getConversationAPI(openChat.conversationId),
    loadingFiles,
  ])
  return {
    conversation,
    // The new list, or the one from before if it did not load.
    files: getState().files.files,
    libraries: getState().library.libraries,
  }
})

export const runProposalCommand = createAsyncThunk<
  AssistantProposal,
  ProposalCommandRequest,
  { state: RootState; rejectValue: string }
>(
  'assistant/runProposalCommand',
  async ({ proposalId, command, actionId, ...choices }, thunkAPI) => {
    try {
      const proposal = await runProposalCommandAPI(proposalId, command, {
        ...choices,
        actionIds: actionId ? [actionId] : undefined,
      })
      if (changesData(command)) thunkAPI.dispatch(refreshChangedViews())
      return proposal
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)
