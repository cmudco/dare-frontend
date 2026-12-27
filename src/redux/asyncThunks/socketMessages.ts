/**
 * Socket.IO Message Thunks
 *
 * Async thunks for sending messages via Socket.IO.
 * These thunks build the payload from Redux state and dispatch socket actions.
 */

import { createAsyncThunk } from '@reduxjs/toolkit'
import type { AppDispatch, RootState } from '../store'
import { selectModelCanMake, selectProviderTools } from '../conversationSlice'
import { saveModelSettings } from './conversation'
import type {
  AttachedImage,
  Conversation,
  Message,
} from '../types/conversation'
import { isSenderMessage, RagMode } from '../types/conversation'
import { SenderType } from '@/utils/constants/conversation'
import { ensemblePayload } from '@/utils/ensemble'
import {
  socketSendMessage,
  socketEditMessage,
  socketRegenerate,
} from '../middleware/socketMiddleware'

// `images` overrides the composer's attached images, for a message that was
// queued earlier with its own.
export type OutgoingMessage = Partial<Message> & { images?: AttachedImage[] }

interface TurnThunkConfig {
  dispatch: AppDispatch
  state: RootState
  rejectValue: string
}

/** The model, sources, tools and settings every kind of turn runs with. */
const buildTurnOptions = (
  state: RootState,
  activeConversation: Conversation,
  skill: string | null | undefined
) => {
  const { conversation } = state
  const providerTools = selectProviderTools(state)

  return {
    file_ids: activeConversation.selectedFileIds ?? [],
    embedding_ids: activeConversation.selectedEmbeddingIds ?? [],
    media_ids: activeConversation.selectedMediaIds ?? [],
    folder_ids: activeConversation.selectedFolderIds ?? [],
    read_folder_ids: activeConversation.selectedReadFolderIds ?? [],
    library_ids: activeConversation.selectedLibraryIds ?? [],
    graph_ids: activeConversation.selectedGraphIds ?? [],
    use_memory: conversation.memoryEnabled,
    referenced_conversation_ids: conversation.referencedConversations.map(
      (conv) => conv.conversationId
    ),
    referenced_conversation_history_limit:
      conversation.referencedConversationHistoryLimit,
    referenced_summary_ids: conversation.referencedSummaries.map(
      (summary) => summary.id
    ),
    // Opaque dispatch id — the BE inverts the encoding in
    // `parse_model_id` (DB-PK string or `litellm:<key>:<model>`).
    model_id: conversation.selectedModel,
    ensemble: state.featureFlags.flags.enableEnsemble
      ? ensemblePayload(conversation.ensemble, conversation.selectedModel)
      : undefined,
    prompt_id: activeConversation.prompt?.id,
    temperature: activeConversation.temperature,
    effort: activeConversation.effort,
    max_tokens: activeConversation.maxTokens,
    max_context_snippets: activeConversation.maxContextSnippets,
    document_similarity_threshold:
      activeConversation.documentSimilarityThreshold,
    rag_mode: activeConversation.ragMode ?? RagMode.ADVANCED,
    history_limit: activeConversation.historyLimit,
    web_search_enabled: providerTools.webSearchEnabled,
    web_fetch_enabled: providerTools.webFetchEnabled,
    code_sandbox_enabled: providerTools.codeSandboxEnabled,
    image_generation_enabled: conversation.imageGenerationEnabled,
    image_generation_settings: {
      size: conversation.imageGenerationSettings.size,
      quality: conversation.imageGenerationSettings.quality,
    },
    audio_transcription_enabled: conversation.audioTranscriptionEnabled,
    audio_transcription_settings: {
      language: conversation.audioTranscriptionSettings.language,
    },
    artifacts_enabled: activeConversation.artifactsEnabled ?? false,
    mcp_server_ids: activeConversation.selectedMcpServerIds || [],
    skill: (selectModelCanMake(state) && skill) || undefined,
  }
}

/** The skill picked for the user's message with this id, or the one it answers. */
const skillFor = (state: RootState, messageId: string) => {
  const messages = state.conversation.activeConversationMessages
  const upTo = messages.findIndex(({ id }) => id === messageId)
  const earlier = messages.slice(0, upTo + 1).reverse()
  return earlier.find(isSenderMessage)?.skill
}

export const sendSocketMessage = createAsyncThunk<
  void,
  OutgoingMessage,
  TurnThunkConfig
>(
  'socket/sendMessageThunk',
  async (message, { dispatch, getState, rejectWithValue }) => {
    const state = getState()
    const { activeConversation, attachedImages } = state.conversation

    if (!state.socket.connected) {
      return rejectWithValue('Socket is not connected')
    }
    if (!activeConversation) {
      return rejectWithValue('No active conversation')
    }

    const options = buildTurnOptions(state, activeConversation, message.skill)
    dispatch(
      socketSendMessage(activeConversation.conversationId, {
        ...options,
        message: message.message,
        sender_type: SenderType.PLAYER,
        images: (message.images ?? attachedImages).map(
          ({ preview, name, type }) => ({ preview, name, type })
        ),
      })
    )
    // So that the user can ask for changes to what this message makes.
    if (options.skill && !options.artifacts_enabled)
      dispatch(saveModelSettings({ artifactsEnabled: true }))
  }
)

/** Replaces the latest user message's text and answers the new version. */
export const editSocketMessage = createAsyncThunk<
  void,
  { messageId: string; newContent: string },
  TurnThunkConfig
>(
  'socket/editMessageThunk',
  async (
    { messageId, newContent },
    { dispatch, getState, rejectWithValue }
  ) => {
    const state = getState()
    const { activeConversation } = state.conversation

    if (!state.socket.connected) {
      return rejectWithValue('Socket is not connected')
    }
    if (!activeConversation) {
      return rejectWithValue('No active conversation')
    }

    dispatch(
      socketEditMessage(activeConversation.conversationId, messageId, {
        ...buildTurnOptions(
          state,
          activeConversation,
          skillFor(state, messageId)
        ),
        message: newContent,
      })
    )
  }
)

export const regenerateSocketResponse = createAsyncThunk<
  void,
  { messageId: string },
  TurnThunkConfig
>(
  'socket/regenerateThunk',
  async ({ messageId }, { dispatch, getState, rejectWithValue }) => {
    const state = getState()
    const { activeConversation } = state.conversation

    if (!state.socket.connected) {
      return rejectWithValue('Socket is not connected')
    }
    if (!activeConversation) {
      return rejectWithValue('No active conversation')
    }

    dispatch(
      socketRegenerate(
        activeConversation.conversationId,
        messageId,
        buildTurnOptions(state, activeConversation, skillFor(state, messageId))
      )
    )
  }
)
