import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { formatTokenCount } from '@/components/Projects/projectSources'
import { Button } from '@/components/ui/button'
import { useSourceSize } from '@/hooks/useSourceSize'
import { useAppSelector } from '@/redux/hooks'
import type { MyFile } from '@/redux/types/files'
import { supportsCodeSandbox } from '@/utils/modelConfigUtils'
import { isSpreadsheetFile } from '@/utils/spreadsheet/protocol'

const NO_FOLDERS: number[] = []

interface PickerFooterProps {
  selectedFiles: MyFile[]
  selectedEmbeddings: MyFile[]
  totalSelected: number
  onClear: () => void
  onDone: () => void
}

const PickerFooter: React.FC<PickerFooterProps> = ({
  selectedFiles,
  selectedEmbeddings,
  totalSelected,
  onClear,
  onDone,
}) => {
  const sandboxOn = useAppSelector(
    (state) =>
      state.conversation.activeConversation?.codeSandboxEnabled ??
      state.conversation.codeSandboxEnabled
  )
  const sandboxAvailable = useAppSelector((state) =>
    supportsCodeSandbox(
      state.conversation.pickerEntries.find(
        (entry) => entry.id === state.conversation.selectedModel
      ),
      state.conversation.activeWalletMeta
    )
  )
  const selectedModel = useAppSelector(
    (state) => state.conversation.selectedModel
  )

  // Tables ticked under either tab are sent to the sandbox.
  const isTable = (file: MyFile) => isSpreadsheetFile(file.name ?? '')
  const tableInFiles = selectedFiles.some(isTable)
  const tableInEmbeddings = selectedEmbeddings.some(isTable)
  const tableHint =
    tableInFiles || tableInEmbeddings
      ? sandboxOn && sandboxAvailable
        ? 'Code sandbox is on: the AI will analyze the whole table.'
        : sandboxAvailable
          ? 'To process this file or run any calculations on it, turn on Code sandbox in chat settings.'
          : "This model can't run code. To process this file or run any calculations on it, pick an OpenAI or Claude model and turn on Code sandbox."
      : null
  const readSize = useSourceSize(
    selectedFiles.map((file) => file.id),
    NO_FOLDERS,
    selectedModel
  )
  const readNote =
    readSize.status !== 'ready'
      ? null
      : readSize.refreshing
        ? `Counting tokens for ${selectedFiles.length === 1 ? 'this file' : 'these files'} on this model…`
        : readSize.size.fitsFullFiles
          ? `The AI reads ${selectedFiles.length === 1 ? 'this file' : 'these files'} in full (${formatTokenCount(readSize.size.estimatedTokens, readSize.size.estimated)}).`
          : null

  const footerNotes = [
    { key: 'read', text: readNote },
    { key: 'table', text: tableHint },
  ].filter((note): note is { key: string; text: string } => Boolean(note.text))

  return (
    <div>
      <AnimatePresence initial={false}>
        {footerNotes.map((note) => (
          <motion.div
            key={note.key}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className='overflow-hidden'
          >
            <p
              className={`mb-2 text-xs text-muted-foreground ${note.key === 'table' ? 'rounded-md bg-muted px-2 py-1.5' : 'px-1'}`}
            >
              {note.text}
            </p>
          </motion.div>
        ))}
      </AnimatePresence>
      <div className='flex items-center justify-between'>
        <Button
          variant='ghost'
          size='sm'
          onClick={onClear}
          className='text-foreground hover:bg-accent'
        >
          Clear
        </Button>
        <Button
          size='sm'
          onClick={onDone}
          className='bg-primary text-primary-foreground hover:bg-primary/90'
        >
          Done{totalSelected > 0 ? ` (${totalSelected})` : ''}
        </Button>
      </div>
    </div>
  )
}

export default PickerFooter
