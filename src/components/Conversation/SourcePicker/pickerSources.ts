import type { MyFile, MyFolder } from '@/redux/types/files'
import type { KnowledgeGraphSummary } from '@/redux/types/knowledgeGraph'
import type { SharedLibrary } from '@/redux/types/library'
import { FileStatus } from '@/utils/constants/file'
import { isReadableInFull } from '@/utils/files'
import { formatTokenEstimate } from '../../Projects/projectSources'
import type { PickerSource, SourceUse } from './types'

const ATTENTION_PATH = '/files?in=attention'

const count = (total: number, noun: string) =>
  `${total.toLocaleString()} ${noun}${total === 1 ? '' : 's'}`

const isSearchable = (file: MyFile) => file.status === FileStatus.PROCESSED

const fileNote = (file: MyFile): PickerSource['note'] => {
  switch (file.status) {
    case FileStatus.PROCESSED:
      return undefined
    case FileStatus.STORED:
      return {
        text: 'Not indexed',
        detail: 'Not indexed yet, so it can only be read in full.',
        fixPath: '/files',
      }
    case FileStatus.FAILED:
      return {
        text: 'Failed',
        detail: file.errorMessage?.trim() || "This file couldn't be processed.",
        fixPath: ATTENTION_PATH,
      }
    case FileStatus.NEEDS_OCR:
      return {
        text: 'Needs OCR',
        detail:
          file.errorMessage?.trim() ||
          'Scanned pages with no text to search. Run OCR to use it.',
        fixPath: ATTENTION_PATH,
      }
    default:
      return {
        text: 'Still processing',
        detail: 'You can pick this file as soon as it is processed.',
      }
  }
}

const fileUses = (file: MyFile): SourceUse[] => {
  if (isSearchable(file)) return ['search', 'read']
  return isReadableInFull(file) ? ['read'] : []
}

export const fileSource = (file: MyFile, shared: boolean): PickerSource => {
  const tokens = file.textTokens ?? null
  return {
    key: `file-${file.id}`,
    kind: 'file',
    id: file.id,
    label: file.name,
    date: file.createdAt,
    tagIds: file.tags,
    size: tokens === null ? '' : formatTokenEstimate(tokens),
    tokens,
    uses: fileUses(file),
    note: fileNote(file),
    shared,
  }
}

export const mediaSource = (file: MyFile, shared: boolean): PickerSource => ({
  key: `media-${file.id}`,
  kind: 'media',
  id: file.id,
  label: file.name,
  date: file.createdAt,
  tagIds: file.tags,
  size: file.mediaType?.replace('_', ' ') ?? '',
  tokens: null,
  uses: isSearchable(file) ? ['read'] : [],
  note: fileNote(file),
  shared,
})

export const folderSource = (
  folder: MyFolder,
  files: ReadonlyMap<number, MyFile>
): PickerSource => {
  const documents = folder.files
    .map((file) => files.get(file.id) ?? file)
    .filter((file) => !file.isMedia)
  const readable = documents.filter(isReadableInFull)
  const searchable = documents.filter(isSearchable)
  const uses: SourceUse[] = []
  if (searchable.length > 0) uses.push('search')
  if (readable.length > 0) uses.push('read')
  const unsearchable = documents.length - searchable.length
  return {
    key: `folder-${folder.id}`,
    kind: 'folder',
    id: folder.id,
    label: folder.name,
    date: folder.updatedAt,
    tagIds: [],
    size: count(documents.length, 'file'),
    tokens: readable.reduce((sum, file) => sum + (file.textTokens ?? 0), 0),
    uses,
    note: folderNote(documents.length, readable.length, unsearchable),
    shared: false,
  }
}

const EMPTY_NOTE = { text: 'Empty', detail: 'No documents in it yet.' }

const folderNote = (
  total: number,
  readable: number,
  unsearchable: number
): PickerSource['note'] => {
  if (total === 0) return EMPTY_NOTE
  if (readable === 0) {
    return {
      text: 'Nothing ready',
      detail: 'None of its documents can be used yet.',
      fixPath: ATTENTION_PATH,
    }
  }
  if (unsearchable === 0) return undefined
  return {
    text:
      unsearchable === total ? 'Not indexed' : `${unsearchable} not indexed`,
    detail: `Search skips ${unsearchable} of its ${count(total, 'file')} until they are indexed.`,
    fixPath: '/files',
  }
}

export const librarySource = (library: SharedLibrary): PickerSource => ({
  key: `library-${library.id}`,
  kind: 'library',
  id: library.id,
  label: library.name,
  tagIds: [],
  size: library.curator,
  tokens: null,
  uses: ['search'],
  shared: false,
})

export const graphSource = (
  graph: KnowledgeGraphSummary,
  files: ReadonlyMap<number, MyFile>
): PickerSource => {
  const ready = graph.fileIds.some((id) => {
    const file = files.get(id)
    return file && isSearchable(file) && !file.isMedia
  })
  return {
    key: `graph-${graph.id}`,
    kind: 'graph',
    id: graph.id,
    label: graph.name,
    date: graph.createdAt,
    tagIds: [],
    size: count(graph.fileIds.length, 'document'),
    tokens: null,
    uses: ready ? ['search'] : [],
    note: ready ? undefined : graphNote(graph.fileIds.length),
    shared: false,
  }
}

const graphNote = (total: number): PickerSource['note'] =>
  total === 0
    ? EMPTY_NOTE
    : {
        text: 'Still processing',
        detail: "This graph's documents are still processing.",
      }

/** A new pick is searched; one that has no index can only be read in full. */
export const defaultUse = ({ uses }: PickerSource): SourceUse =>
  uses.includes('search') ? 'search' : 'read'
