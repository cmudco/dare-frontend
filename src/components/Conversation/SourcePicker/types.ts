export type SourceKind = 'file' | 'folder' | 'library' | 'graph' | 'media'
export type SourceUse = 'search' | 'read'

/** One row of the picker, whatever kind of source is behind it. */
export interface PickerSource {
  key: string
  kind: SourceKind
  id: number
  label: string
  /** ISO timestamp; shared libraries have none. */
  date?: string
  tagIds: number[]
  size: string
  /** Rough tokens of the whole text; null when nobody counted it yet. */
  tokens: number | null
  /** How a chat can use it now; empty while it can't be used at all. */
  uses: SourceUse[]
  /** What limits its use, where to read more, and where to fix it. */
  note?: { text: string; detail: string; fixPath?: string }
  shared: boolean
}

export interface UsedSource {
  source: PickerSource
  use: SourceUse
}
