import {
  FileStatus,
  type DocumentProcessingMode,
  type DocumentParser,
  type DocumentReprocessingAction,
} from '@/utils/constants/file'
import { VectorDbSource } from '@/utils/constants/user'

export interface MyFile {
  failedImageCount?: number
  id: number
  user: string
  name: string
  file: string
  fileType: string
  size: number
  tags: number[]
  jobId?: string
  status: FileStatus
  processingStage?: FileProcessingStage
  vectorDbSource: VectorDbSource
  errorMessage?: string
  isMedia?: boolean
  mediaType?: 'image' | 'video' | 'audio' | 'document' | 'generated_image'
  isGenerated?: boolean
  generationPrompt?: string
  revisedPrompt?: string
  generationParams?: {
    model: string
    size: string
    quality: string
    style: string
  }
  createdAt: string
  updatedAt: string
  sharedBy?: { id: number; name: string; initials: string }
  isSharedByMe?: boolean
  isSharedPublicly?: boolean
  // Document parsing. Headline numbers only — the elements behind them come
  // from the dedicated structure endpoint.
  pageCount?: number | null
  /** Tokens of the whole text, counted once; null until then. */
  textTokens?: number | null
  pagesWithoutText?: number
  processingMode?: DocumentProcessingMode
  parserName?: DocumentParser | null
  structureCounts?: DocumentCounts | null
  ocr?: FileOcrPlan | null
}

export type FileOcrStatus =
  | 'awaiting_approval'
  | 'approved'
  | 'processing'
  | 'complete'
  | 'partial'
  | 'unavailable'

export interface FileOcrPlan {
  status: FileOcrStatus
  statusLabel: string
  detectedPages: number
  pageLimit: number
  maxPageLimit: number
  selectablePages: number
  automaticPageLimit: number
  processedPages: number
  remainingPages?: number
  canContinue?: boolean
  estimatedCostPerPage: string
  modelIdentifier: string
  approvedAt?: string | null
}

export interface VisionModelCandidate {
  identifier: string
  name: string
  estimatedCostPerPage: number
  recommended: boolean
}

export interface VisionModelCatalog {
  models: VisionModelCandidate[]
  selected: string
}

export interface DocumentCounts {
  pages: number
  sections: number
  tables: number
  pictures: number
  pagesWithoutText: number
  contentChars: number
  describedFigures?: number
  transcribedPages?: number
  processedPages?: number
  blankPages?: number
  enrichmentFailures?: number
}

export type FileProcessingStage =
  | 'queued'
  | 'parsing'
  | 'enriching'
  | 'embedding'
  | 'indexing'
  | 'complete'

export type ProcessingJourneyStageStatus =
  | 'running'
  | 'complete'
  | 'partial'
  | 'skipped'
  | 'failed'

export interface ProcessingJourneyStage {
  key: 'parsing' | 'enriching' | 'embedding' | 'indexing'
  label: string
  status: ProcessingJourneyStageStatus
  startedAt: string
  completedAt?: string
  durationSeconds?: number
  details: Record<string, string | number | boolean | null>
  error?: string
}

export interface ProcessingJourneyAttempt {
  number: number
  status: 'processing' | 'complete' | 'failed'
  outcome?: string
  startedAt: string
  completedAt?: string
  durationSeconds?: number
  error?: string
  stages: ProcessingJourneyStage[]
}

export interface FileProcessingJourney {
  version: number
  attempts: ProcessingJourneyAttempt[]
}

export interface FileProcessingJourneyResponse {
  id: number
  name: string
  status: FileStatus
  statusLabel: string
  processingStage: FileProcessingStage
  stageLabel: string
  errorMessage?: string | null
  parserName?: DocumentParser | null
  pageCount?: number | null
  journey: FileProcessingJourney
  createdAt: string
  updatedAt: string
}

/** Where an element sits on its page, as fractions of page width and height. */
export interface ElementBoundingBox {
  left: number
  top: number
  width: number
  height: number
}

export type DocumentElementKind = 'text' | 'table' | 'picture'

/**
 * One element of the parsed document, positioned in reading order.
 *
 * `order` is the document-wide index, not the row position: it is what lets a
 * description generated for a picture be placed back where the picture was.
 */
export interface DocumentElement {
  order: number
  kind: DocumentElementKind
  label: string
  pageNo: number | null
  text?: string
  section?: string
  caption?: string
  tableMarkdown?: string
  bbox?: ElementBoundingBox
  treeDepth?: number
  headingContext?: DocumentHeadingContext[]
  classifications?: DocumentClassification[]
  contentSha256?: string
  enrichment?: DocumentElementEnrichment
}

export interface DocumentHeadingContext {
  order: number
  pageNo: number | null
  text: string
}

export interface DocumentClassification {
  label: string
  confidence: number
}

export interface DocumentElementEnrichment {
  status: 'complete' | 'skipped' | 'error'
  kind: 'figure_description'
  description?: string
  visibleText?: string
  uncertainty?: string
  reason?: string
  error?: string
  model?: string
  cacheHit?: boolean
  provenance: 'machine_generated' | 'machine_routing'
}

export interface DocumentPageEnrichment {
  pageNo: number
  status: 'complete' | 'error'
  kind: 'page_transcription'
  transcriptionMarkdown?: string
  summary?: string
  uncertainty?: string
  error?: string
  model?: string
  cacheHit?: boolean
  provenance: 'machine_generated'
}

export interface DocumentEnrichmentSummary {
  status: 'not_needed' | 'complete' | 'partial' | 'unavailable'
  model?: string
  describedFigures: number
  transcribedPages: number
  attemptedCalls?: number
  visualOperations?: number
  providerRequests?: number
  cacheHits?: number
  failedCalls?: number
  reason?: string
  durationSeconds?: number
  provenance: 'machine_generated'
}

export interface DocumentOutlineEntry {
  order: number
  pageNo: number | null
  text: string
}

export interface FileStructure {
  id: number
  name: string
  status: FileStatus
  parser: string | null
  pageCount: number | null
  pagesWithoutText: number
  counts: DocumentCounts
  outline: DocumentOutlineEntry[]
  elements: DocumentElement[]
  hasText: boolean
  needsOcr: boolean
  enrichment: DocumentEnrichmentSummary
  pageEnrichments: DocumentPageEnrichment[]
}

export interface MyFolder {
  id: number
  user: number
  name: string
  files: MyFile[]
  fileCount: number
  updatedAt: string
}

export type MediaTypeFilter =
  | 'all'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'generated_image'

/** Where the Sources library is browsing; mirrored in the `in` search param. */
export type SourceLocation =
  | { kind: 'home' }
  | { kind: 'all' }
  | { kind: 'tagged' }
  | { kind: 'unfiled' }
  | { kind: 'attention' }
  | { kind: 'libraries' }
  | { kind: 'shared' }
  | { kind: 'deleted' }
  | { kind: 'folder'; folderId: number }

/** The first passage in a file that contains the content-search query. */
export interface ContentMatch {
  fileId: number
  snippet: string
  page: number | null
}

export interface BulkTagRequest {
  fileIds: number[]
  tagIds: number[]
}

export interface BulkTagResponse {
  files: { id: number; tags: number[] }[]
}

export interface FileViewerCapabilities {
  structure: boolean
  map: boolean
}

/** A soft-deleted file in Recently deleted, restorable until purged. */
export interface DeletedFile {
  id: number
  name: string
  fileType: string
  size: number
  deletedAt: string
}

export interface FileState {
  reprocessingRequests: Record<
    number,
    { pending: boolean; error: string | null } | undefined
  >
  viewerCapabilityRequests: Record<number, string | undefined>
  viewerCapabilities: Record<number, FileViewerCapabilities | undefined>
  files: MyFile[]
  folders: MyFolder[]
  loading: boolean
  pollingLoading: boolean
  error: string | null
  selectedTags: number[]
  isModalOpen: boolean
  filename: string
  foldername: string
  jobStatuses: {
    [fileId: number]: {
      status: FileStatus
      jobId?: string
      jobStatus?: string
      processingStage?: FileProcessingStage
    }
  }
  searchQuery: string
  selectedItems: number[]
  isMoveModalOpen: boolean
  mediaTypeFilter: MediaTypeFilter
  sharedFiles: MyFile[]
  deletedFiles: DeletedFile[]
  deletedFilesStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  /** The library's first load; reloads keep showing the list they replace. */
  filesStatus: 'loading' | 'succeeded' | 'failed'
  sharedFilesLoading: boolean
  sharedFilesError: string | null
  shareModalFileId: number | null
  shareModalFileName: string
  /** Matches for `contentSearch.query`; stale once the search box changes. */
  contentSearch: { query: string; matches: ContentMatch[] }
  visionModels: VisionModelCatalog | null
  visionModelsError: string | null
}

export type DocumentMapChunkKind =
  | 'text'
  | 'table'
  | 'figure'
  | 'page_transcription'
  | 'flat'

export interface DocumentMapSection {
  order: number
  level: number
  number?: string | null
  text: string
  pageNo: number | null
  parentOrder: number | null
  chunkCount: number
  children: DocumentMapSection[]
}

export interface DocumentMapEntity {
  kind: string
  text: string
  key: string
  mentions: number
  otherDocuments: number
}

export interface DocumentMapChunk {
  chunkIndex: number
  elementKind: DocumentMapChunkKind
  pageStart: number | null
  pageEnd: number | null
  sectionOrder: number | null
  section: string
  orderStart: number | null
  orderEnd: number | null
  preview: string
  previewTruncated: boolean
  charCount: number
  wordCount: number
  entities?: DocumentMapEntity[]
}

export interface DocumentMapChunkDetail {
  chunkIndex: number
  text: string
  charCount: number
  wordCount: number
}

export interface DocumentMapReference {
  id: number
  sourceChunkIndex: number
  kind: 'section' | 'figure' | 'table' | 'chapter' | 'appendix' | 'page'
  key: string
  rawText: string
  targetOrder: number | null
  targetChunkIndex: number | null
  resolved: boolean
}

export type IndexHealthState =
  | 'verified'
  | 'incomplete'
  | 'missing'
  | 'unavailable'
  | 'unverifiable'
  | 'not_indexed'
  | 'processing'

/** What the vector database holds for this file right now, versus its map rows. */
export interface IndexHealth {
  state: IndexHealthState
  expected: number | null
  present: number
  missingCount: number
  missingChunks: number[]
  unexpected: number
  generation: string
  backend: string | null
  checkedAt: string
  error: string
}

export interface DocumentMap {
  id: number
  name: string
  structured: boolean
  sections: DocumentMapSection[]
  chunks: DocumentMapChunk[]
  references: DocumentMapReference[]
  counts: {
    sections: number
    chunks: number
    references: number
    resolved: number
    entities?: number
    linkedEntities?: number
  }
}

export interface FileReprocessingRequest {
  fileId: number
  action: DocumentReprocessingAction
  modelIdentifier?: string
  processingMode?: DocumentProcessingMode
}

/** Files go up in batches that succeed or fail on their own. Positions index
 *  the list that was sent, so a retry can resend only the failed files. */
export interface FileUploadResult {
  uploaded: MyFile[]
  failedPositions: number[]
  failureReason: string
}

/** A folder upload that stopped partway; the files saved before it stay. */
export interface FolderUploadFailure {
  reason: string
  folderName: string
  uploaded: number
  total: number
}
