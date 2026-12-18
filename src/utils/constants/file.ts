import type { MediaTypeFilter } from '@/redux/types/files'

export const TAG_COLORS: {
  [key: string]: 'yellow' | 'red' | 'blue' | 'green' | 'purple' | 'gray'
} = {
  Archived: 'blue',
  Favorite: 'green',
  Personal: 'yellow',
  GenAI: 'blue',
  Review: 'green',
  Research: 'yellow',
  Important: 'red',
  AutoCorrecting: 'purple',
  MachineLearning: 'gray',
  Steps: 'green',
  Work: 'purple',
}

// Mirrors ALLOWED_EXTENSIONS in dare-backend files/constants.py, which owns
// the list. A file's extension decides; MIME types only judge unnamed files.
export const DOCUMENT_FILE_EXTENSIONS = [
  '.docx',
  '.pdf',
  '.txt',
  '.md',
  '.markdown',
  '.json',
  '.pptx',
  '.ipynb',
  // Spreadsheets
  '.csv',
  '.xls',
  '.xlsx',
]

export const ALLOWED_TYPES_LABEL = `${DOCUMENT_FILE_EXTENSIONS.map((ext) => ext.slice(1)).join(', ')}, images, video and audio`

export const ALLOWED_FILE_EXTENSIONS = [
  ...DOCUMENT_FILE_EXTENSIONS,
  // Images
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.tif',
  '.tiff',
  // Videos
  '.mp4',
  '.webm',
  '.mov',
  '.avi',
  '.mpeg',
  '.ogg',
  // Audio
  '.mp3',
  '.wav',
  '.m4a',
  '.flac',
  '.aac',
  '.wma',
  '.opus',
]

export const ALLOWED_FILE_TYPES = [
  // Documents
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/markdown',
  'text/x-markdown',
  'application/json',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/x-ipynb+json',
  // Spreadsheets
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  // Images
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/tiff',
  // Videos
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
  'video/mpeg',
  'video/ogg',
  // Audio
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/x-m4a',
  'audio/flac',
  'audio/aac',
  'audio/x-ms-wma',
  'audio/opus',
  'audio/ogg',
]

export const MAX_FILE_SIZE_MB = 100

export const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024

// The proxy limits a whole request to 100 MB (client_max_body_size in the
// deployment guide), so a batch stays under it with room for multipart overhead.
export const UPLOAD_BATCH_BYTES = 80 * 1024 * 1024
export const UPLOAD_BATCH_FILES = 5
// Django accepts at most 100 files in one request (DATA_UPLOAD_MAX_NUMBER_FILES).
export const FOLDER_UPLOAD_BATCH_FILES = 100

export enum FileStatus {
  PROCESSING = 0,
  PROCESSED = 1,
  FAILED = 2,
  // Parsed without error, but every page is a scanned image so there was no
  // text to embed. Nothing went wrong, and the file still cannot answer
  // questions — which is why it is neither PROCESSED nor FAILED.
  NEEDS_OCR = 3,
  // Saved with its text for full-file reading, never indexed for search.
  STORED = 4,
}

export const FILE_TABLE_HEADER_TO_KEY = {
  'File Name': 'name',
  'File Type': 'fileType',
  Size: 'size',
  'Date Created': 'createdAt',
  Tags: 'tags',
  Status: 'status',
  Action: null,
} as const

export enum DocumentProcessingMode {
  Basic = 'basic',
  Advanced = 'advanced',
}

export const DOCUMENT_PROCESSING_OPTIONS: Record<
  DocumentProcessingMode,
  { label: string; description: string }
> = {
  [DocumentProcessingMode.Basic]: {
    label: 'Basic',
    description: 'Text only. No images or document layout.',
  },
  [DocumentProcessingMode.Advanced]: {
    label: 'Advanced',
    description: 'Docling: preserves tables, images, and document structure.',
  },
}

// Parser identifiers match the backend; migration 0025 normalizes historical files.
export enum DocumentParser {
  Basic = 'basic',
  Advanced = 'docling',
  Notebook = 'notebook',
}

export const DOCUMENT_PARSER_LABELS: Record<DocumentParser, string> = {
  [DocumentParser.Basic]: 'Basic (text only)',
  [DocumentParser.Advanced]: 'Advanced (Docling)',
  [DocumentParser.Notebook]: 'Notebook',
}

export enum DocumentReprocessingAction {
  Reparse = 'reparse',
  RetryImages = 'retry_images',
}

export const MEDIA_TYPE_OPTIONS: { value: MediaTypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'document', label: 'Documents' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
  { value: 'audio', label: 'Audio' },
  { value: 'generated_image', label: 'Generated images' },
]

/** Matches the server's minimum for content search. */
export const CONTENT_SEARCH_MIN_LENGTH = 3
