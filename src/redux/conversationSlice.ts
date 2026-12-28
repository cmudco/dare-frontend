import { createSelector, createSlice, PayloadAction } from '@reduxjs/toolkit'
import { initialState } from './initialState/conversation'
import type { RootState } from './store'
import {
  getConversations,
  fetchConversationById,
  getAvailableModels,
  getAllModels,
  getActiveModels,
  createConversation,
  deleteConversation,
  updateConversation,
  updateMessageThunk,
  updateConversationSortOrder,
  deleteMultipleConversations,
  cloneConversation,
  updateConversationFeedbackTracking,
  deleteMessage,
  dismissNextAction,
  fetchConversationSummaries,
  fetchSharedConversations,
  toggleFavoriteConversation,
  publishConversation,
  forkConversation,
  fetchConversationMessages,
  applyAgentToConversation,
  switchChatSourceMode,
  attachChatFiles,
  detachChatFile,
} from './asyncThunks/conversation'
import {
  deleteProject,
  moveConversationsToProject,
} from './asyncThunks/project'
import {
  ApprovalDraft,
  ModelSettings,
  ConversationState,
  SearchSettings,
  SourceIds,
  Message,
  Conversation,
  ConversationSummary,
  LLMModel,
  PickerModel,
  ImageGenerationSettings,
  AudioTranscriptionSettings,
  WalletMeta,
  MemoryWriteData,
  EnsembleBriefs,
  EnsembleDepth,
  EnsembleRole,
  isSenderMessage,
} from './types/conversation'
import {
  ToolCallOrigin,
  ToolCallStatus,
  ToolLoopState,
} from '@/utils/constants/toolCalls'
import { ConversationTab, SenderType } from '@/utils/constants/conversation'
import {
  addTokenTotals,
  EMPTY_TOKEN_TOTALS,
  tokenTotals,
  usageRounds,
} from '@/utils/usageDetails'
import { EMPTY_BRIEFS, isEnsembleActive } from '@/utils/ensemble'
import type {
  ToolCallPendingEvent,
  ToolCallAwaitingApprovalEvent,
  ToolCallArgsProgressEvent,
  ToolCallExecutingEvent,
  ToolApprovalsAnsweredEvent,
  ToolCallResultEvent,
  ToolRoundsCappedEvent,
  ContextTraceEvent,
  DeliberationEvent,
} from './types/toolEvents'
import { MyFile } from './types/files'
import { SharedLibrary } from './types/library'
import { Prompt } from './types/prompt'
import {
  filterPickerEntriesByImageGeneration,
  syncPickerEntriesWithMode,
} from './utils/modelSyncHelpers'
import { userLogin, userLogout } from './asyncThunks/user'
import { fetchMyAssessments } from './asyncThunks/assessment'
import { ProjectSourceMode } from '@/utils/constants/project'
import {
  InteractionMode,
  ProviderTool,
} from '@/utils/constants/interactionMode'
import { selectDefaultInteractionMode } from './userSlice'
import { refreshChangedViews } from './asyncThunks/assistant'
import { FileStatus } from '@/utils/constants/file'

const isTextMode = (state: ConversationState) =>
  !state.imageGenerationEnabled && !state.audioTranscriptionEnabled

/** Make `conversation` the active chat and mirror its toggles and model choice. */
function setActiveConversation(
  state: ConversationState,
  conversation: Conversation | null
) {
  const left = state.activeConversation
  if (left && left.conversationId !== conversation?.conversationId) {
    // The list is not reloaded on every switch, so it keeps the model picked
    // for the chat being left: the one the server reports once it has answered.
    const entry = state.conversations.find(
      (c) => c.conversationId === left.conversationId
    )
    const model = isTextMode(state) ? state.selectedModel : state.textModeModel
    if (entry && model) entry.selectedModelRef = model
    if (entry) {
      const { depth, responderIds, chairmanId } = state.ensemble
      entry.ensemble = isEnsembleActive(state.ensemble)
        ? { depth, responderIds, chairmanId }
        : null
    }
  }
  state.activeConversation = conversation
  // Later saves echo the chat back; only a switch may replace local picks.
  if (left?.conversationId !== conversation?.conversationId) {
    selectSources(state, [], conversation)
    selectLibraries(state, [], conversation)
    state.ensemble = conversation?.ensemble
      ? { ...conversation.ensemble, briefs: EMPTY_BRIEFS }
      : initialState.ensemble
    state.chatAttachments = []
    state.pickedSkill = null
  }
  if (conversation) {
    // Update toggle states from conversation
    state.webSearchEnabled = conversation.webSearchEnabled ?? false
    state.webFetchEnabled = conversation.webFetchEnabled ?? false
    state.codeSandboxEnabled = conversation.codeSandboxEnabled ?? false
    state.imageGenerationEnabled = conversation.imageGenerationEnabled ?? false
    state.audioTranscriptionEnabled =
      conversation.audioTranscriptionEnabled ?? false
    state.memoryEnabled = conversation.memoryEnabled ?? false

    const desired = conversation.selectedModelRef ?? null

    state.textModeModel = null
    syncPickerEntriesWithMode(state, desired)
    // Preserve the saved choice until the catalog arrives and validates it.
    if (!state.pickerEntries.length) state.selectedModel = desired
  }
}

/** Change image or audio mode, keeping the chat model to restore on the way back to text. */
function switchModelMode(state: ConversationState, enterMode: () => void) {
  if (isTextMode(state)) state.textModeModel = state.selectedModel
  enterMode()
  if (!isTextMode(state)) {
    syncPickerEntriesWithMode(state, state.selectedModel)
    return
  }
  syncPickerEntriesWithMode(
    state,
    state.textModeModel ?? state.activeConversation?.selectedModelRef
  )
  state.textModeModel = null
}

function selectModel(state: ConversationState, modelId: string | null) {
  state.selectedModel = modelId
  const selectedEntry = state.pickerEntries.find(
    (entry) => entry.id === modelId
  )
  if (
    selectedEntry?.supportsEffort &&
    state.activeConversation &&
    state.activeConversation.effort == null
  ) {
    state.activeConversation.effort = selectedEntry.defaultEffort
  }
}

/** The items with these ids, in the ids' order; ones not loaded are left out. */
function lookUp<T extends { id: number }>(items: T[], ids: number[] = []) {
  const byId = new Map(items.map((item) => [item.id, item]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}

function selectSources(
  state: ConversationState,
  files: MyFile[],
  picked: SourceIds | null
) {
  state.selectedFiles = lookUp(files, picked?.selectedFileIds)
  state.selectedEmbeddings = lookUp(files, picked?.selectedEmbeddingIds)
  state.selectedMediaFiles = lookUp(files, picked?.selectedMediaIds)
}

function selectLibraries(
  state: ConversationState,
  libraries: SharedLibrary[],
  picked: SourceIds | null
) {
  state.selectedLibraries = lookUp(libraries, picked?.selectedLibraryIds)
}

export /** Move the given files into the full-text or the search selection. */
const moveFilesToSourceMode = (
  state: ConversationState,
  fileIds: number[],
  mode: ProjectSourceMode
) => {
  const ids = new Set(fileIds)
  const moving = new Map(
    [...state.selectedFiles, ...state.selectedEmbeddings]
      .filter((file) => ids.has(file.id))
      .map((file) => [file.id, file])
  )
  const files = state.selectedFiles.filter((file) => !ids.has(file.id))
  const embeddings = state.selectedEmbeddings.filter(
    (file) => !ids.has(file.id)
  )
  moving.forEach((file) => {
    // A file with no search index can only be read in full.
    const full =
      mode === ProjectSourceMode.FULL || file.status === FileStatus.STORED
    ;(full ? files : embeddings).push(file)
  })
  state.selectedFiles = files
  state.selectedEmbeddings = embeddings
}

const saveDraft = (
  state: ConversationState,
  { conversationId, text }: { conversationId: string; text: string }
) => {
  state.conversationDrafts = [
    ...state.conversationDrafts.filter(
      (draft) => draft.conversationId !== conversationId
    ),
    { conversationId, draft: text, timestamp: Date.now() },
  ]
}

const conversationSlice = createSlice({
  name: 'conversation',
  initialState: {
    ...initialState,
  },
  reducers: {
    updateSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload
    },
    updateActiveConversation(
      state,
      action: PayloadAction<Conversation | null>
    ) {
      setActiveConversation(state, action.payload)
    },
    loadSelectedFiles(state, action: PayloadAction<MyFile[]>) {
      selectSources(state, action.payload, state.activeConversation)
    },
    loadSelectedLibraries(state, action: PayloadAction<SharedLibrary[]>) {
      selectLibraries(state, action.payload, state.activeConversation)
    },
    updateSelectedModel(state, action: PayloadAction<string | null>) {
      selectModel(state, action.payload)
    },
    setEnsembleDepth(state, action: PayloadAction<EnsembleDepth>) {
      state.ensemble.depth = action.payload
      if (action.payload === 'single') return
      // Leaving single mode seeds the panel with the current model so the
      // picker never opens on an empty bench.
      if (!state.ensemble.responderIds.length && state.selectedModel) {
        state.ensemble.responderIds = [state.selectedModel]
      }
      if (!state.ensemble.chairmanId) {
        state.ensemble.chairmanId = state.selectedModel
      }
    },
    toggleEnsembleResponder(state, action: PayloadAction<string>) {
      const { responderIds, briefs } = state.ensemble
      const index = responderIds.indexOf(action.payload)
      // Angles are positional: a seat's angle leaves with the seat, and a
      // preset's spare angles wait for the next seat to be filled.
      if (index === -1) {
        responderIds.push(action.payload)
        // A bench seated without a single model selected still needs someone
        // to fuse the answers.
        state.ensemble.chairmanId ??= action.payload
      } else {
        responderIds.splice(index, 1)
        if (index < briefs.angles.length) briefs.angles.splice(index, 1)
      }
    },
    setEnsembleChairman(state, action: PayloadAction<string | null>) {
      state.ensemble.chairmanId = action.payload
    },
    setEnsembleBrief(
      state,
      action: PayloadAction<{ role: EnsembleRole; text: string | null }>
    ) {
      state.ensemble.briefs[action.payload.role] = action.payload.text
    },
    setEnsembleAngle(
      state,
      action: PayloadAction<{ seat: number; text: string }>
    ) {
      const { angles } = state.ensemble.briefs
      while (angles.length <= action.payload.seat) angles.push('')
      angles[action.payload.seat] = action.payload.text
    },
    applyEnsembleBriefs(state, action: PayloadAction<EnsembleBriefs>) {
      state.ensemble.briefs = {
        ...action.payload,
        angles: [...action.payload.angles],
      }
    },
    clearEnsemble(state) {
      state.ensemble = {
        depth: 'single',
        responderIds: [],
        chairmanId: null,
        briefs: EMPTY_BRIEFS,
      }
    },
    updateSources(
      state,
      action: PayloadAction<{
        picked: SourceIds
        files: MyFile[]
        libraries: SharedLibrary[]
      }>
    ) {
      const { picked, files, libraries } = action.payload
      if (!state.activeConversation) return
      Object.assign(state.activeConversation, picked)
      // A copied chat's shared files may still be loading in the picker.
      const shown = [
        ...state.selectedFiles,
        ...state.selectedEmbeddings,
        ...state.selectedMediaFiles,
      ]
      selectSources(state, [...shown, ...files], state.activeConversation)
      selectLibraries(state, libraries, state.activeConversation)
    },
    setSourcePickerOpen(state, action: PayloadAction<boolean>) {
      state.sourcePickerOpen = action.payload
    },
    updateMemoryEnabled(state, action: PayloadAction<boolean>) {
      state.memoryEnabled = action.payload
    },
    updateReferencedConversations(
      state,
      action: PayloadAction<Conversation[]>
    ) {
      state.referencedConversations = action.payload
    },
    updateReferencedConversationHistoryLimit(
      state,
      action: PayloadAction<number>
    ) {
      state.referencedConversationHistoryLimit = action.payload
    },
    updateReferencedSummaries(
      state,
      action: PayloadAction<ConversationSummary[]>
    ) {
      state.referencedSummaries = action.payload
    },
    toggleDropdown(state) {
      state.showDropdown = !state.showDropdown
    },
    setHoveredModel(state, action: PayloadAction<string | null>) {
      state.hoveredModel = action.payload
    },
    updateConversationInput(state, action: PayloadAction<string>) {
      state.conversationInput = action.payload
    },
    clearConversation(state) {
      state.activeConversationMessages = []
    },
    updateModelSettings(state, action: PayloadAction<Partial<ModelSettings>>) {
      const patch = action.payload
      if (patch.webSearchEnabled !== undefined) {
        state.webSearchEnabled = patch.webSearchEnabled
      }
      if (patch.webFetchEnabled !== undefined) {
        state.webFetchEnabled = patch.webFetchEnabled
      }
      if (patch.codeSandboxEnabled !== undefined) {
        state.codeSandboxEnabled = patch.codeSandboxEnabled
      }
      if (state.activeConversation)
        Object.assign(state.activeConversation, patch)
    },
    /** Keeps what the user changed on an approval card until they answer it. */
    draftApproval(
      state,
      action: PayloadAction<{ toolCallId: string; draft: ApprovalDraft }>
    ) {
      const { toolCallId, draft } = action.payload
      state.approvalDrafts[toolCallId] = {
        ...state.approvalDrafts[toolCallId],
        ...draft,
      }
    },
    updateManualTool(
      state,
      action: PayloadAction<{
        conversationId: string
        tool: ProviderTool
        on: boolean
      }>
    ) {
      const { conversationId, tool, on } = action.payload
      const chat = state.activeConversation
      if (chat?.conversationId !== conversationId) return
      const others = (chat.manualTools ?? []).filter((item) => item !== tool)
      chat.manualTools = on ? [...others, tool] : others
    },
    updateSearchSettings(
      state,
      action: PayloadAction<Partial<SearchSettings>>
    ) {
      if (state.activeConversation) {
        Object.assign(state.activeConversation, action.payload)
      }
    },
    updateImageGenerationEnabled(state, action: PayloadAction<boolean>) {
      switchModelMode(state, () => {
        state.imageGenerationEnabled = action.payload
        if (state.activeConversation) {
          state.activeConversation.imageGenerationEnabled = action.payload
        }
      })
    },
    updateSelectedMcpServers(state, action: PayloadAction<number[]>) {
      if (state.activeConversation) {
        state.activeConversation.selectedMcpServerIds = action.payload
      }
    },
    /**
     * Apply all agent settings to the active conversation in a single action.
     * This consolidates multiple individual updates for better performance and cleaner code.
     */
    updateImageGenerationSettings(
      state,
      action: PayloadAction<ImageGenerationSettings>
    ) {
      state.imageGenerationSettings = action.payload
    },
    updateAudioTranscriptionEnabled(state, action: PayloadAction<boolean>) {
      switchModelMode(state, () => {
        state.audioTranscriptionEnabled = action.payload
        if (state.activeConversation) {
          state.activeConversation.audioTranscriptionEnabled = action.payload
        }
      })
    },
    updateAudioTranscriptionSettings(
      state,
      action: PayloadAction<AudioTranscriptionSettings>
    ) {
      state.audioTranscriptionSettings = action.payload
    },
    setIsTranscribingAudio(state, action: PayloadAction<boolean>) {
      state.isTranscribingAudio = action.payload
    },
    addMessage(state, action: PayloadAction<Message>) {
      const index = state.activeConversationMessages.findIndex(
        (msg) => msg?.id === action.payload.id
      )
      if (index !== -1) {
        state.activeConversationMessages[index] = action.payload
      } else {
        state.activeConversationMessages.push(action.payload)
      }
    },
    updateMessage(state, action: PayloadAction<Partial<Message>>) {
      const index = state.activeConversationMessages.findIndex(
        (msg) => msg?.id == action.payload.id
      )
      if (index !== -1) {
        state.activeConversationMessages[index] = {
          ...state.activeConversationMessages[index],
          ...action.payload,
          message: `${action.payload.message}`,
        }
      }
    },
    setAllModels(state, action: PayloadAction<LLMModel[]>) {
      state.allModels = action.payload
    },
    updateConversationTitle(state, action: PayloadAction<string>) {
      if (!state.activeConversation) return
      state.activeConversation.title = action.payload
      const index = state.conversations.findIndex(
        (conv) =>
          conv.conversationId === state.activeConversation?.conversationId
      )
      if (index !== -1) {
        state.conversations[index] = {
          ...state.conversations[index],
          title: action.payload,
        }
      }
    },
    updateConversationHistory(state, action: PayloadAction<Message[]>) {
      state.activeConversationMessages = action.payload
    },
    setPrompt(state, action: PayloadAction<Prompt | null>) {
      if (state.activeConversation) {
        state.activeConversation.prompt = action.payload
      }
    },
    resetConversation(state) {
      // Clear conversation and related data
      state.activeConversation = null
      state.activeConversationMessages = []
      state.selectedFiles = []
      state.selectedEmbeddings = []
      state.selectedMediaFiles = []
      state.selectedLibraries = []
      state.memoryEnabled = false
      state.ensemble = { ...initialState.ensemble, responderIds: [] }
      state.conversationInput = ''
      state.referencedConversations = []

      // Reset feature toggles
      state.imageGenerationEnabled = false
      state.audioTranscriptionEnabled = false
      state.webSearchEnabled = false
      state.webFetchEnabled = false
      state.codeSandboxEnabled = false

      // Reset to text models — no auto-select (conversationModel is undefined → null)
      syncPickerEntriesWithMode(state)
    },
    updateConversationOrder(state, action: PayloadAction<string[]>) {
      const orderedConversations: Conversation[] = []
      action.payload.forEach((conversationId, index) => {
        const conversation = state.conversations.find(
          (c) => c.conversationId === conversationId
        )
        if (conversation) {
          const updatedConversation = {
            ...conversation,
            sortOrder: (index + 1) * 10,
          }
          orderedConversations.push(updatedConversation)
        }
      })
      state.conversations = orderedConversations
    },
    toggleConversationSelection(state, action: PayloadAction<string>) {
      const conversationId = action.payload
      const index = state.selectedConversations.indexOf(conversationId)
      if (index > -1) {
        state.selectedConversations.splice(index, 1)
      } else {
        state.selectedConversations.push(conversationId)
      }
    },
    setSelectedConversations(state, action: PayloadAction<string[]>) {
      state.selectedConversations = action.payload
    },
    clearSelectedConversations(state) {
      state.selectedConversations = []
    },
    saveDraftForConversation(
      state,
      action: PayloadAction<{ conversationId: string; text: string }>
    ) {
      saveDraft(state, action.payload)
    },
    /** A question Ask DARE filled in, below what the user has already typed. */
    questionPrepared(
      state,
      action: PayloadAction<{ conversationId: string; text: string }>
    ) {
      const { conversationId, text } = action.payload
      // While a message is edited the box holds that, and the draft waits.
      const isInBox =
        state.activeConversation?.conversationId === conversationId &&
        state.editMessageId === null
      const typed = isInBox
        ? state.conversationInput
        : (state.conversationDrafts.find(
            (draft) => draft.conversationId === conversationId
          )?.draft ?? '')
      if (typed.includes(text)) return
      const joined = [typed.trim(), text].filter(Boolean).join('\n\n')
      saveDraft(state, { conversationId, text: joined })
      if (isInBox) state.conversationInput = joined
    },
    /** Editing borrows the message box; null gives it back. */
    messageEdited(state, action: PayloadAction<string | null>) {
      state.editMessageId = action.payload
    },
    loadDraftForConversation(state, action: PayloadAction<string>) {
      const conversationId = action.payload
      const draft = state.conversationDrafts.find(
        (d) => d.conversationId === conversationId
      )
      state.conversationInput = draft?.draft || ''
    },
    clearDraftForConversation(state, action: PayloadAction<string>) {
      const conversationId = action.payload
      state.conversationDrafts = state.conversationDrafts.filter(
        (d) => d.conversationId !== conversationId
      )
    },
    clearOldDrafts(state, action: PayloadAction<number>) {
      const maxAge = action.payload || 1 * 24 * 60 * 60 * 1000 // 1 day default
      const cutoffTime = Date.now() - maxAge
      state.conversationDrafts = state.conversationDrafts.filter(
        (d) => d.timestamp > cutoffTime
      )
    },
    setAutoSaveEnabled(state, action: PayloadAction<boolean>) {
      state.autoSaveEnabled = action.payload
    },
    addAttachedImage(
      state,
      action: PayloadAction<{
        id: string
        preview: string
        name: string
        size: number
        type: string
      }>
    ) {
      state.attachedImages.push(action.payload)
    },
    removeAttachedImage(state, action: PayloadAction<string>) {
      state.attachedImages = state.attachedImages.filter(
        (img) => img.id !== action.payload
      )
    },
    clearAttachedImages(state) {
      state.attachedImages = []
    },
    /** Picks what the next message makes; null leaves it to the chat's switch. */
    pickSkill(state, action: PayloadAction<string | null>) {
      state.pickedSkill = action.payload
    },
    clearChatAttachments(state) {
      state.chatAttachments = []
    },
    setHistorySidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.historySidebarCollapsed = action.payload
    },
    setImageGenerating(
      state,
      action: PayloadAction<{ generating: boolean; prompt: string | null }>
    ) {
      state.isGeneratingImage = action.payload.generating
      state.imageGenerationPrompt = action.payload.prompt
    },
    setActiveTab(state, action: PayloadAction<ConversationTab>) {
      state.activeTab = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(userLogout.pending, (state) => {
        state.ensemble = initialState.ensemble
        state.approvalDrafts = initialState.approvalDrafts
      })
      .addCase(userLogin.pending, (state) => {
        state.ensemble = initialState.ensemble
      })
      // A running assessment shows only its own chats; drop the rest at once
      // instead of waiting for the list to reload.
      .addCase(fetchMyAssessments.fulfilled, (state, action) => {
        const running = action.payload.running
        if (!running) return
        state.conversations = state.conversations.filter(
          (conversation) => conversation.assessment === running.id
        )
        if (
          state.activeConversation &&
          state.activeConversation.assessment !== running.id
        ) {
          state.activeConversation = null
          state.activeConversationMessages = []
        }
      })
    builder
      .addCase(getConversations.pending, (state) => {
        state.conversationListStatus = 'pending'
        state.loading = true
        state.error = null
      })
      .addCase(
        getConversations.fulfilled,
        (state, action: PayloadAction<Conversation[]>) => {
          state.conversationListStatus = 'succeeded'
          state.loading = false
          state.conversations = action.payload
        }
      )
      .addCase(getConversations.rejected, (state, action) => {
        state.conversationListStatus = 'failed'
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(getAvailableModels.pending, (state) => {
        state.modelCatalogStatus = 'pending'
        state.loading = true
        state.error = null
      })
      .addCase(
        getAvailableModels.fulfilled,
        (
          state,
          action: PayloadAction<{
            models: PickerModel[]
            wallet: WalletMeta | null
          }>
        ) => {
          state.modelCatalogStatus = 'succeeded'
          state.loading = false
          state.modelCatalog = action.payload.models
          syncPickerEntriesWithMode(state, state.selectedModel)
          state.activeWalletMeta = action.payload.wallet
          const chatModels = filterPickerEntriesByImageGeneration(
            state.modelCatalog,
            false
          )
          const seated = state.ensemble.responderIds.map((id) =>
            chatModels.some((entry) => entry.id === id)
          )
          state.ensemble.responderIds = state.ensemble.responderIds.filter(
            (_, i) => seated[i]
          )
          state.ensemble.briefs.angles = state.ensemble.briefs.angles.filter(
            (_, i) => seated[i] ?? true
          )
          const selectedEntry = state.pickerEntries.find(
            (entry) => entry.id === state.selectedModel
          )
          if (
            selectedEntry?.supportsEffort &&
            state.activeConversation &&
            state.activeConversation.effort == null
          ) {
            state.activeConversation.effort = selectedEntry.defaultEffort
          }
        }
      )
      .addCase(getAvailableModels.rejected, (state, action) => {
        state.modelCatalogStatus = 'failed'
        state.loading = false
        state.error = action.payload as string
        console.error('Failed to load models:', action.payload)
      })
      .addCase(createConversation.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createConversation.fulfilled, (state, action) => {
        state.loading = false
        state.conversations.unshift(action.payload)
        state.referencedConversations = []
        state.referencedSummaries = []
      })
      .addCase(createConversation.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(fetchConversationById.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchConversationById.fulfilled, (state, action) => {
        state.loading = false
        state.activeConversation = action.payload

        const index = state.conversations.findIndex(
          (conv) => conv.conversationId === action.payload.conversationId
        )
        if (index !== -1) {
          state.conversations[index] = action.payload
        }
      })
      .addCase(fetchConversationById.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(deleteConversation.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteConversation.fulfilled, (state, action) => {
        state.loading = false
        state.conversations = state.conversations.filter(
          (conv) => conv.conversationId !== action.payload
        )
        state.conversationDrafts = state.conversationDrafts.filter(
          (draft) => draft.conversationId !== action.payload
        )
      })
      .addCase(deleteConversation.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(updateConversation.pending, (state, action) => {
        state.loading = true
        state.error = null
        state.latestConversationSave[action.meta.arg.conversationId] =
          action.meta.requestId
      })
      .addCase(updateConversation.fulfilled, (state, action) => {
        state.loading = false
        const { conversationId } = action.payload
        const index = state.conversations.findIndex(
          (conv) => conv.conversationId === conversationId
        )
        if (index !== -1) {
          state.conversations[index] = action.payload
        }
        // A newer save is still on its way: the open chat already shows its
        // edit, and this older reply would put the previous value back.
        if (
          state.latestConversationSave[conversationId] !== action.meta.requestId
        )
          return
        delete state.latestConversationSave[conversationId]
        if (state.activeConversation?.conversationId === conversationId) {
          state.activeConversation = action.payload
        }
      })
      .addCase(refreshChangedViews.fulfilled, (state, action) => {
        const open = state.activeConversation
        // The user may have opened another chat meanwhile, or a save of this
        // one is under way and its reply will bring the change along.
        if (
          !action.payload ||
          action.payload.conversation.conversationId !== open?.conversationId ||
          state.latestConversationSave[open.conversationId]
        )
          return
        const { conversation, libraries } = action.payload
        // A copied chat can hold files of its first owner, which are in no list.
        const files = [
          ...state.selectedFiles,
          ...state.selectedEmbeddings,
          ...state.selectedMediaFiles,
          ...action.payload.files,
        ]
        // Only an agent brings a model; otherwise the one picked here stays.
        const picked =
          conversation.selectedAgent === open.selectedAgent
            ? state.selectedModel
            : null
        setActiveConversation(state, conversation)
        if (picked) selectModel(state, picked)
        selectSources(state, files, conversation)
        selectLibraries(state, libraries, conversation)
      })
      .addCase(dismissNextAction.fulfilled, (state, action) => {
        const message = state.activeConversationMessages.find(
          ({ id }) => id === action.meta.arg
        )
        if (message) message.nextAction = null
      })
      .addCase(updateConversation.rejected, (state, action) => {
        const { conversationId } = action.meta.arg
        if (
          state.latestConversationSave[conversationId] === action.meta.requestId
        )
          delete state.latestConversationSave[conversationId]
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(applyAgentToConversation.fulfilled, (state, action) => {
        const { conversation, modelRef, files, libraries } = action.payload
        const index = state.conversations.findIndex(
          (conv) => conv.conversationId === conversation.conversationId
        )
        if (index !== -1) state.conversations[index] = conversation
        if (
          state.activeConversation?.conversationId !==
          conversation.conversationId
        ) {
          return
        }
        setActiveConversation(state, conversation)
        if (modelRef) selectModel(state, modelRef)
        selectSources(state, files, conversation)
        selectLibraries(state, libraries, conversation)
      })
      .addCase(moveConversationsToProject.fulfilled, (state, action) => {
        action.payload.moved.forEach((moved) => {
          const index = state.conversations.findIndex(
            (conv) => conv.conversationId === moved.conversationId
          )
          if (index !== -1) {
            state.conversations[index] = moved
          }
          if (
            state.activeConversation?.conversationId === moved.conversationId
          ) {
            state.activeConversation = moved
          }
        })
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        const { projectId, deleteConversations } = action.payload
        if (deleteConversations) {
          state.conversations = state.conversations.filter(
            (conv) => conv.project !== projectId
          )
          if (state.activeConversation?.project === projectId) {
            state.activeConversation = null
          }
          return
        }
        state.conversations.forEach((conv) => {
          if (conv.project === projectId) conv.project = null
        })
        if (state.activeConversation?.project === projectId) {
          state.activeConversation.project = null
        }
      })
      .addCase(updateMessageThunk.fulfilled, (state, action) => {
        const messageIndex = state.activeConversationMessages.findIndex(
          (msg) => msg?.id == action.payload.id
        )
        if (messageIndex !== -1) {
          state.activeConversationMessages[messageIndex] = {
            ...state.activeConversationMessages[messageIndex],
            feedbackType: action.payload.feedbackType,
            feedbackText: action.payload.feedbackText,
          }
        }
      })
      .addCase(updateMessageThunk.rejected, (state, action) => {
        state.error = action.payload as string
      })
      .addCase(deleteMessage.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteMessage.fulfilled, (state, action) => {
        state.loading = false
        state.activeConversationMessages =
          state.activeConversationMessages.filter(
            (msg) => msg?.id?.toString() !== action.payload
          )
      })
      .addCase(deleteMessage.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(updateConversationSortOrder.pending, (state) => {
        state.loading = true
      })
      .addCase(updateConversationSortOrder.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(updateConversationSortOrder.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(deleteMultipleConversations.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteMultipleConversations.fulfilled, (state, action) => {
        state.loading = false
        state.conversations = state.conversations.filter(
          (conv) => !action.payload.includes(conv.conversationId)
        )
        state.conversationDrafts = state.conversationDrafts.filter(
          (draft) => !action.payload.includes(draft.conversationId)
        )
        state.selectedConversations = []
      })
      .addCase(deleteMultipleConversations.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(cloneConversation.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(cloneConversation.fulfilled, (state, action) => {
        state.loading = false
        state.conversations.unshift(action.payload)
      })
      .addCase(cloneConversation.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(getAllModels.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(
        getAllModels.fulfilled,
        (state, action: PayloadAction<LLMModel[]>) => {
          state.loading = false
          state.allModels = action.payload
        }
      )
      .addCase(getAllModels.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
        console.error('Failed to load all models:', action.payload)
      })
      .addCase(
        getActiveModels.fulfilled,
        (state, action: PayloadAction<LLMModel[]>) => {
          state.activeModels = action.payload
        }
      )
      .addCase(getActiveModels.rejected, (_state, action) => {
        console.error('Failed to load active models:', action.payload)
      })
      .addCase(switchChatSourceMode.pending, (state, action) => {
        const { fileIds, mode } = action.meta.arg
        moveFilesToSourceMode(state, fileIds, mode)
      })
      .addCase(switchChatSourceMode.fulfilled, (state, action) => {
        if (
          state.activeConversation?.conversationId ===
          action.payload.conversationId
        ) {
          state.activeConversation = action.payload
        }
      })
      .addCase(switchChatSourceMode.rejected, (state, action) => {
        const { fileIds, mode } = action.meta.arg
        moveFilesToSourceMode(
          state,
          fileIds,
          mode === ProjectSourceMode.FULL
            ? ProjectSourceMode.SEARCH
            : ProjectSourceMode.FULL
        )
      })
      .addCase(attachChatFiles.pending, (state, action) => {
        const { requestId, arg } = action.meta
        state.chatAttachments.push(
          ...arg.files.map((file, index) => ({
            key: `${requestId}-${index}`,
            requestId,
            name: file.name,
            fileId: null,
          }))
        )
      })
      .addCase(attachChatFiles.fulfilled, (state, action) => {
        const { requestId, arg } = action.meta
        // A reply for a chat the user has since left belongs to that chat.
        if (state.activeConversation?.conversationId !== arg.conversationId) {
          return
        }
        const { files, selectedFileIds } = action.payload
        state.activeConversation.selectedFileIds = selectedFileIds
        state.chatAttachments
          .filter((item) => item.requestId === requestId)
          .forEach((item, index) => {
            item.fileId = files[index].id
          })
        const known = new Set(state.selectedFiles.map((file) => file.id))
        state.selectedFiles.push(...files.filter((file) => !known.has(file.id)))
      })
      .addCase(attachChatFiles.rejected, (state, action) => {
        state.chatAttachments = state.chatAttachments.filter(
          (item) => item.requestId !== action.meta.requestId
        )
      })
      .addCase(detachChatFile.fulfilled, (state, action) => {
        const fileId = action.meta.arg
        if (
          state.activeConversation?.conversationId ===
          action.payload.conversationId
        ) {
          state.activeConversation = action.payload
        }
        state.selectedFiles = state.selectedFiles.filter(
          (file) => file.id !== fileId
        )
        state.chatAttachments = state.chatAttachments.filter(
          (item) => item.fileId !== fileId
        )
      })
      .addCase(
        updateConversationFeedbackTracking.fulfilled,
        (state, action) => {
          // Update the active conversation with new feedback tracking values
          if (
            state.activeConversation?.conversationId ===
            action.payload.conversationId
          ) {
            state.activeConversation.feedbackAutoPromptCount =
              action.payload.feedbackAutoPromptCount
            state.activeConversation.feedbackLastPromptMessageCount =
              action.payload.feedbackLastPromptMessageCount
            state.activeConversation.feedbackLastPromptTimestamp =
              action.payload.feedbackLastPromptTimestamp
          }

          // Also update in conversations array
          const idx = state.conversations.findIndex(
            (c) => c.conversationId === action.payload.conversationId
          )
          if (idx !== -1) {
            state.conversations[idx].feedbackAutoPromptCount =
              action.payload.feedbackAutoPromptCount
            state.conversations[idx].feedbackLastPromptMessageCount =
              action.payload.feedbackLastPromptMessageCount
            state.conversations[idx].feedbackLastPromptTimestamp =
              action.payload.feedbackLastPromptTimestamp
          }
        }
      )
      .addCase(
        updateConversationFeedbackTracking.rejected,
        (_state, action) => {
          console.error('Failed to update feedback tracking:', action.payload)
        }
      )
      // ─────────────────────────────────────────────────────────────────────
      // Conversation Sharing thunks
      // ─────────────────────────────────────────────────────────────────────
      .addCase(fetchSharedConversations.fulfilled, (state, action) => {
        state.sharedConversations = action.payload
      })
      .addCase(fetchConversationSummaries.fulfilled, (state, action) => {
        state.conversationSummaries = action.payload
      })
      .addCase(toggleFavoriteConversation.fulfilled, (state, action) => {
        const idx = state.conversations.findIndex(
          (conversation) =>
            conversation.conversationId === action.payload.conversationId
        )
        if (idx !== -1) {
          state.conversations[idx] = action.payload
        }
        if (
          state.activeConversation?.conversationId ===
          action.payload.conversationId
        ) {
          state.activeConversation = action.payload
        }
      })
      .addCase(publishConversation.fulfilled, (state, action) => {
        // Update in user's own conversations list
        const idx = state.conversations.findIndex(
          (c) => c.conversationId === action.payload.conversationId
        )
        if (idx !== -1) {
          state.conversations[idx] = action.payload
        }
        // Also update activeConversation if it's the same
        if (
          state.activeConversation?.conversationId ===
          action.payload.conversationId
        ) {
          state.activeConversation = action.payload
        }
      })
      .addCase(forkConversation.fulfilled, (state, action) => {
        // Add forked conversation to user's list and switch to "mine" tab
        state.conversations.unshift(action.payload)
        state.activeTab = ConversationTab.MINE
        setActiveConversation(state, action.payload)
      })
      .addCase(fetchConversationMessages.fulfilled, (state, action) => {
        // The person may have opened another chat while these were on their way.
        if (state.activeConversation?.conversationId !== action.meta.arg) return
        // A reply still running server-side is stored empty until it ends;
        // keep the text already streamed here until its next chunk lands.
        const streamed = new Map(
          state.activeConversationMessages
            .filter((msg) => msg.streaming && msg.message)
            .map((msg) => [String(msg.id), msg.message])
        )
        state.activeConversationMessages = action.payload.map((msg) =>
          !msg.message && streamed.has(String(msg.id))
            ? { ...msg, message: streamed.get(String(msg.id)) ?? '' }
            : msg
        )
        const pending = new Set(state.pendingActiveGenerationIds)
        state.activeConversationMessages.forEach((message) => {
          if (pending.has(String(message.id))) message.streaming = true
        })
        state.pendingActiveGenerationIds = []
      })
      // ─────────────────────────────────────────────────────────────────────
      // Socket.IO message handlers (from socketMiddleware)
      // ─────────────────────────────────────────────────────────────────────
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: { conversationHistory: Message[] }
        } => action.type === 'socket/conversation_history',
        (state, action) => {
          // Authenticated conversations are loaded through the REST messages API.
          // Socket history remains a fallback for public/auto-subscribed sessions.
          if (
            action.payload.conversationHistory &&
            state.activeConversationMessages.length === 0
          ) {
            state.activeConversationMessages =
              action.payload.conversationHistory
          }
        }
      )
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: Message & { regenerate?: boolean }
        } => action.type === 'socket/message',
        (state, action) => {
          const existingIndex = state.activeConversationMessages.findIndex(
            (msg) => msg.id === action.payload.id
          )

          if (existingIndex !== -1) {
            // Message exists - update it (handles regenerate and deduplication)
            state.activeConversationMessages[existingIndex] = {
              ...state.activeConversationMessages[existingIndex],
              ...action.payload,
            }
            const message = state.activeConversationMessages[existingIndex]
            // The placeholder that opens a new run carries no tool calls.
            if (message.streaming && action.payload.regenerate) {
              message.toolCalls = []
            }
            if (
              !message.streaming &&
              message.toolLoopState !== ToolLoopState.INTERRUPTED
            ) {
              message.toolLoopState = undefined
              message.toolLoopNotice = undefined
            }
          } else {
            // New message - add it
            state.activeConversationMessages.push(action.payload)
          }
        }
      )
      .addMatcher(
        (action): action is { type: string; payload: Partial<Message> } =>
          action.type === 'socket/ai_stream',
        (state, action) => {
          const index = state.activeConversationMessages.findIndex(
            (msg) => msg.id === action.payload.id
          )
          if (index !== -1) {
            state.activeConversationMessages[index] = {
              ...state.activeConversationMessages[index],
              ...action.payload,
            }
          }
        }
      )
      // A turn still running server-side when the user re-opens its chat:
      // persisted history only has the empty placeholder, so mark it live.
      .addMatcher(
        (action): action is { type: string; payload: { messageId: number } } =>
          action.type === 'socket/generation_active',
        (state, action) => {
          const id = String(action.payload.messageId)
          const message = state.activeConversationMessages.find(
            (msg) => String(msg.id) === id
          )
          if (message) {
            message.streaming = true
          } else if (!state.pendingActiveGenerationIds.includes(id)) {
            state.pendingActiveGenerationIds.push(id)
          }
        }
      )
      .addMatcher(
        (action): action is { type: string; payload: { title: string } } =>
          action.type === 'socket/conversation_title',
        (state, action) => {
          if (state.activeConversation) {
            state.activeConversation.title = action.payload.title
            // Also update in conversations list
            const index = state.conversations.findIndex(
              (conv) =>
                conv.conversationId === state.activeConversation?.conversationId
            )
            if (index !== -1) {
              state.conversations[index].title = action.payload.title
            }
          }
        }
      )
      .addMatcher(
        (action): action is { type: string; payload: Partial<Message> } =>
          action.type === 'socket/edit_message',
        (state, action) => {
          const index = state.activeConversationMessages.findIndex(
            (msg) => msg.id === action.payload.id
          )
          if (index !== -1) {
            state.activeConversationMessages[index] = {
              ...state.activeConversationMessages[index],
              ...action.payload,
            }
          }
        }
      )
      // Voice transcription - put text in input for user review
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: { text: string; status: string; error?: string }
        } => action.type === 'socket/voice_transcription',
        (state, action) => {
          const { status, text } = action.payload
          // Stop transcribing on complete or error
          if (status === 'complete' || status === 'error') {
            state.isTranscribingAudio = false
          }
          // Only set input text on successful completion
          if (status === 'complete' && text) {
            state.conversationInput = text
          }
        }
      )
      // Tool Call Pending - the model started writing a tool call.
      // Also absorbs throttled args-progress updates for the same call.
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: ToolCallPendingEvent | ToolCallArgsProgressEvent
        } =>
          action.type === 'socket/tool_call_pending' ||
          action.type === 'socket/tool_call_args_progress',
        (state, action) => {
          const { messageId, toolCallId } = action.payload
          if (messageId == null) return
          const msg = state.activeConversationMessages.find(
            (m) => m.id.toString() === messageId.toString()
          )
          // Silently drop events for messages not in the store
          if (!msg) return
          if (!msg.toolCalls) {
            msg.toolCalls = []
          }
          msg.toolLoopState = ToolLoopState.ACTIVE
          msg.toolLoopNotice = undefined
          const existing = msg.toolCalls.find((tc) => tc.id === toolCallId)
          if (existing) {
            // Only update argsChars, and only while still PENDING —
            // late throttled updates must never undo EXECUTING
            if (
              existing.status === ToolCallStatus.PENDING &&
              'argsChars' in action.payload
            ) {
              existing.argsChars = action.payload.argsChars
            }
            return
          }
          // Only the full pending event carries tool identity — never
          // create an entry from an args-progress event alone
          if (action.type === 'socket/tool_call_pending') {
            const payload = action.payload as ToolCallPendingEvent
            msg.toolCalls.push({
              id: payload.toolCallId,
              toolName: payload.toolName,
              serverSlug: payload.serverSlug,
              origin: payload.origin,
              status: ToolCallStatus.PENDING,
              round: payload.round,
            })
          }
        }
      )
      // Arguments complete: the call waits for the user, or is running
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: ToolCallAwaitingApprovalEvent | ToolCallExecutingEvent
        } =>
          action.type === 'socket/tool_call_awaiting_approval' ||
          action.type === 'socket/tool_call_executing',
        (state, action) => {
          const { messageId, toolCallId } = action.payload
          if (messageId == null) return
          const msg = state.activeConversationMessages.find(
            (m) => m.id.toString() === messageId.toString()
          )
          if (!msg) return
          if (!msg.toolCalls) {
            msg.toolCalls = []
          }
          msg.toolLoopState = ToolLoopState.ACTIVE
          msg.toolLoopNotice = undefined
          // Find the matching tool call by unique id only
          // (DO NOT fallback to toolName - multiple calls of same tool would match the wrong entry)
          let toolCall = msg.toolCalls.find((tc) => tc.id === toolCallId)
          if (
            toolCall?.status === ToolCallStatus.COMPLETED ||
            toolCall?.status === ToolCallStatus.FAILED ||
            toolCall?.status === ToolCallStatus.CANCELLED
          ) {
            return
          }
          if (!toolCall) {
            // Defensive upsert in case the pending event was missed
            toolCall = {
              id: action.payload.toolCallId,
              toolName: action.payload.toolName,
              serverSlug: action.payload.serverSlug,
              origin: action.payload.origin,
              status: action.payload.status,
              round: action.payload.round,
            }
            msg.toolCalls.push(toolCall)
          }
          // A new request starts from what the AI sent, whatever an earlier one held.
          if (action.payload.status === ToolCallStatus.AWAITING_APPROVAL)
            delete state.approvalDrafts[toolCallId]
          toolCall.status = action.payload.status
          toolCall.arguments = action.payload.arguments
        }
      )
      .addMatcher(
        (
          action
        ): action is { type: string; payload: ToolApprovalsAnsweredEvent } =>
          action.type === 'socket/tool_approvals_answered',
        (state, action) => {
          const { messageId, calls, approvedTools, manualTools } =
            action.payload
          const message = state.activeConversationMessages.find(
            ({ id }) => Number(id) === messageId
          )
          if (!message || !state.activeConversation) return
          state.activeConversation.approvedTools = approvedTools
          state.activeConversation.manualTools = manualTools
          for (const answered of calls) {
            delete state.approvalDrafts[answered.id]
            const call = message.toolCalls?.find(({ id }) => id === answered.id)
            // The turn may already have moved on with it.
            if (call?.status !== ToolCallStatus.AWAITING_APPROVAL) continue
            call.status = answered.status
            call.arguments = answered.arguments
          }
        }
      )
      // Tool Call Result - tool finished (completed or failed)
      .addMatcher(
        (action): action is { type: string; payload: ToolCallResultEvent } =>
          action.type === 'socket/tool_call_result',
        (state, action) => {
          const { messageId, toolCallId, status, origin, error } =
            action.payload
          delete state.approvalDrafts[toolCallId]
          if (messageId == null) return
          const msg = state.activeConversationMessages.find(
            (m) => m.id.toString() === messageId.toString()
          )
          if (!msg) return
          if (!msg.toolCalls) {
            msg.toolCalls = []
          }
          // Find the matching tool call by unique id only
          // (DO NOT fallback to toolName - multiple calls of same tool would match the wrong entry)
          let toolCall = msg.toolCalls.find((tc) => tc.id === toolCallId)
          if (!toolCall) {
            // Defensive upsert in case pending/executing events were missed
            toolCall = {
              id: action.payload.toolCallId,
              toolName: action.payload.toolName,
              serverSlug: action.payload.serverSlug,
              origin: action.payload.origin,
              status,
              round: action.payload.round,
            }
            msg.toolCalls.push(toolCall)
          }
          toolCall.status = status
          // Exactly one result field is set, keyed by origin
          switch (origin) {
            case ToolCallOrigin.DARE:
              toolCall.dareResult = action.payload.dareResult
              // If the DARE result indicates failure, also surface its error
              if (
                action.payload.dareResult &&
                action.payload.dareResult.success === false &&
                action.payload.dareResult.error
              ) {
                toolCall.error = action.payload.dareResult.error
                toolCall.status = ToolCallStatus.FAILED
              }
              break
            case ToolCallOrigin.MCP:
              toolCall.mcpResult = action.payload.mcpResult
              break
            case ToolCallOrigin.PROVIDER:
              toolCall.providerResult = action.payload.providerResult
              break
          }
          if (error) {
            toolCall.error = error
          }
        }
      )
      // Context Trace - how the turn's prompt was assembled (once, pre-round-1)
      .addMatcher(
        (action): action is { type: string; payload: ContextTraceEvent } =>
          action.type === 'socket/context_trace',
        (state, action) => {
          const { messageId } = action.payload
          if (messageId == null) return
          const msg = state.activeConversationMessages.find(
            (m) => m.id.toString() === messageId.toString()
          )
          // Silently drop events for messages not in the store — the trace
          // is also persisted on the message, so a refresh recovers it.
          if (!msg) return
          msg.contextTrace = action.payload.trace
        }
      )
      // Deliberation - the multi-model panel/council behind the turn (snapshots)
      .addMatcher(
        (action): action is { type: string; payload: DeliberationEvent } =>
          action.type === 'socket/deliberation',
        (state, action) => {
          const { messageId } = action.payload
          if (messageId == null) return
          const msg = state.activeConversationMessages.find(
            (m) => m.id.toString() === messageId.toString()
          )
          if (!msg) return
          msg.deliberation = action.payload.deliberation
        }
      )
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: MemoryWriteData & { messageId: string | number }
        } => action.type === 'socket/memory_written',
        (state, action) => {
          const { messageId, ...write } = action.payload
          const msg = state.activeConversationMessages.find(
            (m) => m.id.toString() === messageId.toString()
          )
          // The writer runs long after the reply, so the conversation may
          // already be closed. Dropping is safe — this is stored on the
          // message too, and reopening the thread brings it back.
          if (!msg) return
          msg.memoryWriteData = write
        }
      )
      .addMatcher(
        (action): action is { type: string; payload: ToolRoundsCappedEvent } =>
          action.type === 'socket/tool_rounds_capped',
        (state, action) => {
          const { messageId } = action.payload
          if (messageId == null) return
          const message = state.activeConversationMessages.find(
            (item) => item.id.toString() === messageId.toString()
          )
          if (!message) return
          message.toolLoopState = ToolLoopState.CAPPED
          message.toolLoopNotice =
            'The research limit was reached. DARE is preparing the best available answer.'
        }
      )
      .addMatcher(
        (
          action
        ): action is {
          type: string
          payload: { error?: string; message?: string }
        } =>
          // Not websocket/error: a dropped connection does not end the turn,
          // which keeps running server-side and resumes on reconnect.
          action.type === 'socket/error',
        (state, action) => {
          const notice =
            action.payload?.message ||
            action.payload?.error ||
            'The connection was interrupted before the tool could finish.'

          state.activeConversationMessages.forEach((message) => {
            const activeCalls = message.toolCalls?.filter(
              (toolCall) =>
                toolCall.status === ToolCallStatus.PENDING ||
                toolCall.status === ToolCallStatus.AWAITING_APPROVAL ||
                toolCall.status === ToolCallStatus.EXECUTING
            )
            if (!message.streaming && !activeCalls?.length) return

            message.streaming = false
            message.toolLoopState = ToolLoopState.INTERRUPTED
            message.toolLoopNotice = notice
            activeCalls?.forEach((toolCall) => {
              toolCall.status = ToolCallStatus.FAILED
              toolCall.error = notice
            })
          })
        }
      )
  },
})

export const {
  setEnsembleDepth,
  toggleEnsembleResponder,
  setEnsembleChairman,
  setEnsembleBrief,
  setEnsembleAngle,
  applyEnsembleBriefs,
  clearEnsemble,
  updateSearchQuery,
  updateActiveConversation,
  updateSelectedModel,
  updateSources,
  setSourcePickerOpen,
  updateMemoryEnabled,
  updateImageGenerationEnabled,
  updateAudioTranscriptionEnabled,
  updateImageGenerationSettings,
  updateAudioTranscriptionSettings,
  setIsTranscribingAudio,
  updateModelSettings,
  draftApproval,
  updateManualTool,
  updateSearchSettings,
  toggleDropdown,
  setHoveredModel,
  updateConversationInput,
  addMessage,
  clearConversation,
  updateMessage,
  setAllModels,
  updateConversationTitle,
  updateConversationHistory,
  setPrompt,
  resetConversation,
  updateConversationOrder,
  toggleConversationSelection,
  setSelectedConversations,
  clearSelectedConversations,
  updateReferencedConversations,
  updateReferencedConversationHistoryLimit,
  updateReferencedSummaries,
  loadSelectedFiles,
  loadSelectedLibraries,
  saveDraftForConversation,
  questionPrepared,
  messageEdited,
  loadDraftForConversation,
  clearDraftForConversation,
  clearOldDrafts,
  setAutoSaveEnabled,
  addAttachedImage,
  removeAttachedImage,
  clearAttachedImages,
  pickSkill,
  clearChatAttachments,
  setHistorySidebarCollapsed,
  setImageGenerating,
  updateSelectedMcpServers,
  setActiveTab,
} = conversationSlice.actions
const selectMessages = (state: RootState) =>
  state.conversation.activeConversationMessages

/** The open chat's picks, as the ids it saves and sends with every message. */
export const selectSourceIds = createSelector(
  [(state: RootState) => state.conversation.activeConversation],
  (chat): Required<SourceIds> => ({
    selectedFileIds: chat?.selectedFileIds ?? [],
    selectedEmbeddingIds: chat?.selectedEmbeddingIds ?? [],
    selectedMediaIds: chat?.selectedMediaIds ?? [],
    selectedFolderIds: chat?.selectedFolderIds ?? [],
    selectedReadFolderIds: chat?.selectedReadFolderIds ?? [],
    selectedLibraryIds: chat?.selectedLibraryIds ?? [],
    selectedGraphIds: chat?.selectedGraphIds ?? [],
  })
)

/** Every document read in full, picked directly or through a folder. */
export const selectReadFileIds = createSelector(
  [
    (state: RootState) => state.conversation.selectedFiles,
    (state: RootState) => selectSourceIds(state).selectedReadFolderIds,
    (state: RootState) => state.files.folders,
  ],
  (files, folderIds, folders) => [
    ...new Set([
      ...files.map((file) => file.id),
      ...folders
        .filter((folder) => folderIds.includes(folder.id))
        .flatMap((folder) => folder.files.filter((file) => !file.isMedia))
        .map((file) => file.id),
    ]),
  ]
)

/** How many sources the open chat uses; a folder or a graph counts as one. */
export const selectSourceCount = (state: RootState) => {
  const { conversation, files } = state
  const picked = selectSourceIds(state)
  return (
    new Set(
      [...conversation.selectedFiles, ...conversation.selectedEmbeddings].map(
        (file) => file.id
      )
    ).size +
    conversation.selectedMediaFiles.length +
    files.folders.filter(
      (folder) =>
        picked.selectedFolderIds.includes(folder.id) ||
        picked.selectedReadFolderIds.includes(folder.id)
    ).length +
    conversation.selectedLibraries.length +
    picked.selectedGraphIds.length
  )
}

export const selectSelectedPickerEntry = createSelector(
  [
    (state: RootState) => state.conversation.pickerEntries,
    (state: RootState) => state.conversation.selectedModel,
  ],
  (entries, selectedModel) =>
    entries.find((entry) => entry.id === selectedModel)
)

export const selectFinishedReplies = createSelector(
  [selectMessages],
  (messages) =>
    messages.filter(
      (message) =>
        message.senderType === SenderType.AI_ASSISTANT && !message.streaming
    )
)

/** The latest reply with usage; failed and image replies used none of the window. */
export const selectLastMeasuredReply = createSelector(
  [selectFinishedReplies],
  (replies) =>
    [...replies].reverse().find((message) => usageRounds(message).length > 0)
)

export const selectChatTokenTotals = createSelector(
  [selectFinishedReplies],
  (replies) =>
    replies.map(tokenTotals).reduce(addTokenTotals, EMPTY_TOKEN_TOTALS)
)

/** A dropped document still uploading; sending now would leave it out. */
export const selectAttachmentsUploading = (state: RootState) =>
  state.conversation.chatAttachments.some((item) => item.fileId === null)

/** The open chat is someone else's, shared with this person. */
export const selectIsVisitor = ({ conversation }: RootState) =>
  conversation.activeConversation?.isOwner === false

export const selectOpenChatId = ({ conversation }: RootState) =>
  conversation.activeConversation?.conversationId ?? null

/** Whether the reply with this id is still being written. */
export const selectIsBeingWritten = (
  { conversation }: RootState,
  messageId: number | null
) =>
  conversation.activeConversationMessages.some(
    ({ id, streaming }) => streaming && Number(id) === messageId
  )

/** The skill picked for the question that this reply answers. */
export const selectSkillBehind = (
  { conversation }: RootState,
  replyId: string
) => {
  const messages = conversation.activeConversationMessages
  const reply = messages.findIndex(({ id }) => id === replyId)
  const earlier = messages.slice(0, reply).reverse()
  return earlier.find(isSenderMessage)?.skill
}

/** Whether the model that answers, in a council the chairman, can use tools. */
export const selectModelCanMake = ({
  conversation,
  featureFlags,
}: RootState) => {
  const { ensemble, modelCatalog, selectedModel } = conversation
  const isCouncil =
    featureFlags.flags.enableEnsemble && isEnsembleActive(ensemble)
  const chairmanId = isCouncil ? ensemble.chairmanId : null
  const answering = chairmanId ?? selectedModel
  const model = modelCatalog.find(({ id }) => id === answering)
  return model?.supportsTools !== false
}

/** The server refuses a send until this socket has joined the chat's room. */
export const selectChatJoined = ({ conversation, socket }: RootState) =>
  socket.connected &&
  !!conversation.activeConversation &&
  socket.subscribedConversations.includes(
    conversation.activeConversation.conversationId
  )

/** The mode the open chat runs in: its own, else the user's default. */
export const selectInteractionMode = (state: RootState) =>
  state.conversation.activeConversation?.interactionMode ??
  selectDefaultInteractionMode(state)

/** Which provider tools the next message may use: Manual keeps its own list. */
export const selectProviderTools = createSelector(
  [
    (state: RootState) => state.conversation.activeConversation,
    selectInteractionMode,
    (state: RootState) => state.conversation.webSearchEnabled,
    (state: RootState) => state.conversation.webFetchEnabled,
    (state: RootState) => state.conversation.codeSandboxEnabled,
  ],
  (chat, mode, webSearchEnabled, webFetchEnabled, codeSandboxEnabled) => {
    if (mode === InteractionMode.MANUAL) {
      const turnedOn = new Set(chat?.manualTools)
      return {
        webSearchEnabled: turnedOn.has(ProviderTool.WEB_SEARCH),
        webFetchEnabled: turnedOn.has(ProviderTool.WEB_FETCH),
        codeSandboxEnabled: turnedOn.has(ProviderTool.CODE_SANDBOX),
      }
    }
    return {
      webSearchEnabled: chat?.webSearchEnabled ?? webSearchEnabled,
      webFetchEnabled: chat?.webFetchEnabled ?? webFetchEnabled,
      codeSandboxEnabled: chat?.codeSandboxEnabled ?? codeSandboxEnabled,
    }
  }
)

export default conversationSlice.reducer
