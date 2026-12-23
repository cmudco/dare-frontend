import type { MyFile } from '@/redux/types/files'
import { DOCUMENT_PARSER_LABELS, FileStatus } from '@/utils/constants/file'
import { isSpreadsheetFile } from '@/utils/spreadsheet/protocol'

// Tables are searched by a summary card, so their parser is not the story.
export const sourceLabel = (
  name: string,
  parserName: keyof typeof DOCUMENT_PARSER_LABELS
): string =>
  isSpreadsheetFile(name) ? 'Table' : DOCUMENT_PARSER_LABELS[parserName]

// New uploads sort last alphabetically; pin them on top so they are seen.
export const byReadiness = (files: MyFile[]): MyFile[] => [
  ...files.filter((file) => file.status !== FileStatus.PROCESSED),
  ...files.filter((file) => file.status === FileStatus.PROCESSED),
]

// Why a file can't be picked yet, and where the user fixes it.
export const unreadyNote = (file: MyFile): string | null => {
  if (file.status === FileStatus.FAILED) {
    return file.errorMessage?.trim() || "This file couldn't be processed."
  }
  if (file.status === FileStatus.NEEDS_OCR) {
    return (
      file.errorMessage?.trim() ||
      'Scanned pages with no text to search. Run OCR to use it.'
    )
  }
  if (file.status === FileStatus.STORED) {
    return 'Not indexed yet, so it can only be read in full.'
  }
  return null
}

// Ticking a picked source unpicks it; ticking a new one adds it.
export const toggleById = <T extends { id: number }>(
  items: T[],
  item: T
): T[] =>
  items.some((entry) => entry.id === item.id)
    ? items.filter((entry) => entry.id !== item.id)
    : [...items, item]

export const matchesQuery = (name: string, query: string): boolean =>
  name.toLowerCase().includes(query.toLowerCase())
