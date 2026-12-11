import { ConversationState } from '../types/conversation'
import { ConversationTab } from '../../utils/constants/conversation'
import { MyFile, MyFolder } from '../types/files'
import { Tag } from '../types/tags'
import { SharedLibrary } from '../types/library'
import { loadDraftsFromLocalStorage } from '../../utils/draftStorage'
import { DEFAULT_IMAGE_SETTINGS } from '../../utils/constants/imageGeneration'
import { DEFAULT_TRANSCRIPTION_SETTINGS } from '../../utils/constants/audioTranscription'
import { EMPTY_BRIEFS } from '../../utils/ensemble'

export const initialState: ConversationState = {
  conversationListStatus: 'idle',
  modelCatalogStatus: 'idle',
  conversations: [],
  conversationSummaries: [],
  activeConversation: null,
  loading: false,
  error: null,
  searchQuery: '',
  activeConversationMessages: [],
  pendingActiveGenerationIds: [],
  selectedModel: null,
  textModeModel: null,
  latestConversationSave: {},
  ensemble: {
    depth: 'single',
    responderIds: [],
    chairmanId: null,
    briefs: EMPTY_BRIEFS,
  },
  pickerEntries: [],
  modelCatalog: [],
  activeWalletMeta: null,
  selectedFiles: [] as MyFile[],
  selectedEmbeddings: [] as MyFile[],
  selectedMediaFiles: [] as MyFile[], // NEW: Persistent media files
  selectedTags: [] as Tag[],
  selectedFolders: [] as MyFolder[],
  selectedLibraries: [] as SharedLibrary[],
  selectedGraphIds: [] as number[],
  sourcePickerOpen: false,
  memoryEnabled: false,
  selectedConversations: [],
  referencedConversations: [],
  referencedConversationHistoryLimit: 10,
  referencedSummaries: [],
  showDropdown: false,
  hoveredModel: null,
  conversationInput: '',
  allModels: [],
  activeModels: [],
  conversationDrafts: loadDraftsFromLocalStorage(),
  autoSaveEnabled: true,
  attachedImages: [],
  chatAttachments: [],
  webSearchEnabled: false,
  webFetchEnabled: false,
  codeSandboxEnabled: false,
  imageGenerationEnabled: false,
  audioTranscriptionEnabled: false,
  artifactsEnabled: false,
  isGeneratingImage: false,
  imageGenerationPrompt: null,
  imageGenerationSettings: DEFAULT_IMAGE_SETTINGS,
  isTranscribingAudio: false,
  audioTranscriptionSettings: DEFAULT_TRANSCRIPTION_SETTINGS,
  historySidebarCollapsed: false,
  // Sharing state
  sharedConversations: [],
  activeTab: ConversationTab.MINE,
}
