import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MODEL_CONFIG } from '@/config/modelConfig'
import { useReadSize } from '@/hooks/useReadSize'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/redux/hooks'
import type { SearchSettings as Settings } from '@/redux/types/conversation'
import { RagMode } from '@/utils/constants/conversation'
import ChatSourceRow from './ChatSourceRow'
import { GLIDE } from './motion'
import ReadBudget from './ReadBudget'
import SearchSettings from './SearchSettings'
import { SEARCH_STYLES } from './searchStyles'
import { tableHint } from './tableHint'
import type { PickerSource, SourceUse, UsedSource } from './types'

const HEADING = 'flex h-8 items-center justify-between gap-2 px-2'
const EMPTY = 'px-2 py-2 text-xs text-muted-foreground'

interface ChatSourcesProps {
  used: UsedSource[]
  onUseChange: (source: PickerSource, use: SourceUse | null) => void
  onSettingsChange: (settings: Partial<Settings>) => void
  onClear: () => void
  onDone: () => void
}

/** What this chat uses, grouped by how, so the rows don't have to say it. */
const ChatSources = ({
  used,
  onUseChange,
  onSettingsChange,
  onClear,
  onDone,
}: ChatSourcesProps) => {
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const style = conversation?.ragMode ?? RagMode.ADVANCED
  const passages =
    conversation?.maxContextSnippets ?? MODEL_CONFIG.maxContextSnippets
  const [settingsOpen, setSettingsOpen] = useState(false)
  const readSize = useReadSize()
  const { tooLong, sandboxAvailable, sandboxTakesFiles } = readSize
  const hint = tableHint(used, sandboxAvailable, sandboxTakesFiles)
  const searched = used.filter(({ use }) => use === 'search')
  const read = used.filter(({ use }) => use === 'read')
  // Folded again once nothing is searched, so they return folded too.
  if (settingsOpen && searched.length === 0) setSettingsOpen(false)

  const row = ({ source, use }: UsedSource) => (
    <ChatSourceRow
      key={source.key}
      source={source}
      use={use}
      showTokens={tooLong}
      onUseChange={(next) => onUseChange(source, next)}
    />
  )

  return (
    <section
      aria-label='In this chat'
      className='flex min-h-0 min-w-0 flex-col border-t border-border @xl:border-t-0 @xl:border-l'
    >
      <div className='flex h-12 shrink-0 items-center justify-between border-b border-border px-4'>
        <h3 className='text-sm font-semibold'>In this chat</h3>
        <span className='text-xs text-muted-foreground tabular-nums'>
          {used.length === 1 ? '1 source' : `${used.length} sources`}
        </span>
      </div>
      {used.length === 0 ? (
        <p className='flex-1 px-8 py-16 text-center text-sm text-muted-foreground'>
          Pick a source and it shows up here.
        </p>
      ) : (
        <motion.div
          layoutScroll
          role='group'
          aria-label='Sources in this chat'
          className='min-h-0 flex-1 overflow-y-auto p-2'
        >
          {/* One flat list: a row keeps its identity across sections, so it glides there. */}
          <AnimatePresence initial={false} mode='popLayout'>
            <motion.div
              key='searched'
              layout='position'
              transition={{ layout: GLIDE }}
              className={HEADING}
            >
              <h4 className='text-xs font-semibold'>Searched</h4>
              {searched.length > 0 && (
                <button
                  type='button'
                  aria-expanded={settingsOpen}
                  aria-label={`Search settings: ${SEARCH_STYLES[style].label}, ${passages} passages`}
                  onClick={() => setSettingsOpen(!settingsOpen)}
                  className='-mr-2 flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs text-muted-foreground tabular-nums transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
                >
                  {SEARCH_STYLES[style].label}, {passages}{' '}
                  {passages === 1 ? 'passage' : 'passages'}
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 transition-transform',
                      settingsOpen && 'rotate-180'
                    )}
                  />
                </button>
              )}
            </motion.div>
            {settingsOpen && (
              <motion.div
                key='settings'
                layout='position'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={{ layout: GLIDE, opacity: { duration: 0.18 } }}
              >
                <SearchSettings
                  style={style}
                  passages={passages}
                  minimumMatch={
                    conversation?.documentSimilarityThreshold ??
                    MODEL_CONFIG.documentSimilarityThreshold
                  }
                  hasGraph={searched.some(
                    ({ source }) => source.kind === 'graph'
                  )}
                  onChange={onSettingsChange}
                />
              </motion.div>
            )}
            {searched.map(row)}
            {searched.length === 0 && (
              <motion.p
                key='no-search'
                layout='position'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ layout: GLIDE }}
                className={EMPTY}
              >
                Nothing is searched.
              </motion.p>
            )}
            <motion.div
              key='read'
              layout='position'
              transition={{ layout: GLIDE }}
              className={cn(HEADING, 'mt-3')}
            >
              <h4 className='text-xs font-semibold'>
                Read in full (full context)
              </h4>
              <ReadBudget {...readSize} />
            </motion.div>
            {tooLong && (
              <motion.p
                key='too-long'
                layout='position'
                role='alert'
                className='px-2 pb-2 text-xs text-destructive'
              >
                Too much for this model to read. Search some of these instead.
              </motion.p>
            )}
            {read.map(row)}
            {read.length === 0 && (
              <motion.p
                key='no-read'
                layout='position'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ layout: GLIDE }}
                className={EMPTY}
              >
                Nothing is read in full.
              </motion.p>
            )}
            {hint && (
              <motion.p
                key='table-hint'
                layout='position'
                transition={{ layout: GLIDE }}
                className='mx-2 mt-3 mb-1 border-t border-border pt-3 text-xs text-muted-foreground'
              >
                {hint}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      )}
      <div className='flex h-14 shrink-0 items-center justify-between border-t border-border pr-4 pl-1'>
        <Button
          variant='ghost'
          size='sm'
          disabled={used.length === 0}
          onClick={onClear}
          className='text-muted-foreground'
        >
          Clear all
        </Button>
        <Button
          size='sm'
          onClick={onDone}
          className='bg-primary text-primary-foreground hover:bg-primary/90'
        >
          Done
        </Button>
      </div>
    </section>
  )
}

export default ChatSources
