import { isSpreadsheetFile } from '@/utils/spreadsheet/protocol'
import type { UsedSource } from './types'

/** Text alone is a poor way to calculate over a table; say what works. */
export const tableHint = (
  used: UsedSource[],
  sandboxAvailable: boolean,
  sandboxTakesFiles: boolean
): string | null => {
  const hasTable = used.some(
    ({ source }) => source.kind === 'file' && isSpreadsheetFile(source.label)
  )
  if (!hasTable) return null
  if (sandboxTakesFiles) {
    return 'Code sandbox is on: the AI will analyze the whole table.'
  }
  return sandboxAvailable
    ? 'To run calculations on a table, turn on Code sandbox in chat settings.'
    : 'To run calculations on a table, pick an OpenAI or Claude model and turn on Code sandbox.'
}
