import type { AttachedImage } from '@/redux/types/conversation'
import type { MyFile } from '@/redux/types/files'
import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_FILE_TYPES,
  FileStatus,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_MB,
  TAG_COLORS,
} from './constants/file'
import { formatDurationSeconds } from './dateUtils'

/** Socket events use relative paths; REST history may return absolute URLs. */
export const resolveMediaUrl = (fileUrl: string): string =>
  new URL(fileUrl, `${import.meta.env.VITE_DJANGO_BACKEND_URL}/`).href

/** Journey durations: an absent value means the step is still running. */
export const formatJourneyDuration = (seconds?: number): string =>
  seconds == null ? 'In progress' : formatDurationSeconds(seconds)

export const formatJourneyDetail = (key: string, value: unknown): string => {
  if (key === 'parserReportedSeconds' && typeof value === 'number') {
    return formatDurationSeconds(value)
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') return value.toLocaleString()
  return String(value).split('_').join(' ')
}

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function getTagColor(
  tagName: string
): 'yellow' | 'red' | 'blue' | 'green' | 'purple' | 'gray' {
  if (TAG_COLORS[tagName]) {
    return TAG_COLORS[tagName]
  }

  const colors: Array<'yellow' | 'red' | 'blue' | 'green' | 'purple' | 'gray'> =
    ['yellow', 'red', 'blue', 'green', 'purple']

  const hash =
    tagName.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) %
    colors.length

  return colors[hash]
}

export const getFileExtension = (filename: string): string => {
  return filename.split('.').pop()?.toLowerCase() || ''
}

/** Browsers disagree on MIME types (.md arrives as text/markdown or nothing),
 *  so an extension always decides, the same rule the server applies. */
export function isAllowedFileType(file: File): boolean {
  const dot = file.name.lastIndexOf('.')
  if (dot > 0) {
    return ALLOWED_FILE_EXTENSIONS.includes(file.name.slice(dot).toLowerCase())
  }
  return ALLOWED_FILE_TYPES.includes(file.type)
}

export const readAsDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    // readAsDataURL always yields a string.
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

/** An image as a composer attachment: a data-URL preview, never the File. */
export const readAttachedImage = async (
  file: File,
  name = file.name
): Promise<AttachedImage> => ({
  id: `${Date.now()}-${Math.random()}`,
  preview: await readAsDataUrl(file),
  name,
  size: file.size,
  type: file.type,
})

/** Has text a chat can read in full, whether or not it is indexed. */
export const isReadableInFull = (file: MyFile): boolean =>
  file.status === FileStatus.PROCESSED || file.status === FileStatus.STORED

export const MEDIA_MIME = /^(image|video|audio)\//

/** Why a dropped file cannot be uploaded as a document, or null when it can. */
export const documentUploadProblem = (file: File): string | null => {
  if (file.size === 0) return `“${file.name}” is empty.`
  if (file.size > MAX_FILE_SIZE)
    return `“${file.name}” is over ${MAX_FILE_SIZE_MB} MB.`
  if (!isAllowedFileType(file)) return `“${file.name}” is not a supported type.`
  return null
}

/** Files the user has to act on: failed, scanned pages waiting on OCR, or
 *  processed with a warning or failed figure descriptions. */
export const needsAttention = (file: MyFile): boolean =>
  file.status === FileStatus.FAILED ||
  file.status === FileStatus.NEEDS_OCR ||
  file.ocr?.status === 'awaiting_approval' ||
  file.ocr?.status === 'partial' ||
  (file.status === FileStatus.PROCESSED &&
    (!!file.errorMessage || !!file.failedImageCount))

const readAllEntries = (
  reader: FileSystemDirectoryReader
): Promise<FileSystemEntry[]> =>
  new Promise((resolve, reject) => {
    const entries: FileSystemEntry[] = []
    // readEntries returns a directory in batches; an empty batch ends it.
    const next = () =>
      reader.readEntries((batch) => {
        if (batch.length === 0) return resolve(entries)
        entries.push(...batch)
        next()
      }, reject)
    next()
  })

const filesUnder = async (entry: FileSystemEntry): Promise<File[]> => {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject)
    )
    return [file]
  }
  const children = await readAllEntries(
    (entry as FileSystemDirectoryEntry).createReader()
  )
  return (await Promise.all(children.map(filesUnder))).flat()
}

/** The files inside what was dropped, walking into folders.
 *  `dataTransfer.files` holds only an empty placeholder for a folder. */
export const readDroppedItems = async (
  items: DataTransferItemList
): Promise<{ folderName: string; files: File[] }> => {
  // Entries must be taken before the first await: the list empties after the drop event.
  const entries = Array.from(items)
    .map((item) => item.webkitGetAsEntry())
    .filter((entry): entry is FileSystemEntry => entry !== null)
  const files = (await Promise.all(entries.map(filesUnder))).flat()
  const folder = entries.find((entry) => entry.isDirectory)
  return { folderName: folder?.name ?? '', files }
}

export const countFiles = (count: number): string =>
  `${count} ${count === 1 ? 'file' : 'files'}`

/** For a toast: it reaches the user wherever they went during the upload. */
export const notUploadedMessage = (failed: number, total: number): string =>
  `${failed} of ${countFiles(total)} could not be uploaded.`
