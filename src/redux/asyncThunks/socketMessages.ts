/**
 * Socket.IO Message Thunks
 *
 * Async thunks for sending messages via Socket.IO.
 * These thunks build the payload from Redux state and dispatch socket actions.
 */

import { createAsyncThunk } from '@reduxjs/toolkit'
import type { AppDispatch, RootState } from '../store'
import type {
  AttachedImage,
  Conversation,
  Message,
} from '../types/conversation'
import { RagMode } from '../types/conversation'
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
  activeConversation: Conversation
) => {
  const { conversation } = state

  return {
    file_ids: conversation.selectedFiles.map((file) => file.id),
    embedding_ids: conversation.selectedEmbeddings.map((file) => file.id),
    media_ids: conversation.selectedMediaFiles.map((file) => file.id),
    tag_ids: conversation.selectedTags.map((tag) => tag.id),
    folder_ids: conversation.selectedFolders.map((folder) => folder.id),
    library_ids: conversation.selectedLibraries.map((library) => library.id),
    graph_ids: conversation.selectedGraphIds,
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
    web_search_enabled: conversation.webSearchEnabled,
    web_fetch_enabled:
      activeConversation.webFetchEnabled ?? conversation.webFetchEnabled,
    code_sandbox_enabled:
      activeConversation.codeSandboxEnabled ?? conversation.codeSandboxEnabled,
    image_generation_enabled: conversation.imageGenerationEnabled,
    image_generation_settings: {
      size: conversation.imageGenerationSettings.size,
      quality: conversation.imageGenerationSettings.quality,
    },
    audio_transcription_enabled: conversation.audioTranscriptionEnabled,
    audio_transcription_settings: {
      language: conversation.audioTranscriptionSettings.language,
    },
    artifacts_enabled: conversation.artifactsEnabled,
    mcp_server_ids: activeConversation.selectedMcpServerIds || [],
    dare_tool_slugs: activeConversation.selectedDareToolSlugs || [],
  }
}

export const sendSocketMessage = createAsyncThunk<
  void,
  OutgoingMessage,
  TurnThunkConfig
>(
  'socket/sendMessageThunk',
  async (message, { dispatch, getState, rejectWithValue }) => {
    const state = getState()
    const { activeConversation, attachedImages, artifactsEnabled } =
      state.conversation

    if (!state.socket.connected) {
      return rejectWithValue('Socket is not connected')
    }
    if (!activeConversation) {
      return rejectWithValue('No active conversation')
    }

    // Artifact context for modification
    const { activeArtifactId, artifacts, sidecarOpen } = state.artifact
    const activeArtifact = activeArtifactId ? artifacts[activeArtifactId] : null
    const shouldSendArtifactContext =
      artifactsEnabled && sidecarOpen && activeArtifact?.status === 'completed'

    dispatch(
      socketSendMessage(activeConversation.conversationId, {
        ...buildTurnOptions(state, activeConversation),
        message: message.message,
        sender_type: SenderType.PLAYER,
        artifact_action: shouldSendArtifactContext ? 'auto' : undefined,
        active_artifact_id: shouldSendArtifactContext
          ? activeArtifactId
          : undefined,
        images: (message.images ?? attachedImages).map(
          ({ preview, name, type }) => ({ preview, name, type })
        ),
      })
    )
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
        ...buildTurnOptions(state, activeConversation),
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
        buildTurnOptions(state, activeConversation)
      )
    )
  }
)
