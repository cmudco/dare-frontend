import { forwardRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCompactTokens } from '../../Projects/projectSources'
import { GLIDE } from './motion'
import SourceIcon from './SourceIcon'
import SourceNote from './SourceNote'
import type { PickerSource, SourceUse } from './types'
import UseSwitch from './UseSwitch'

interface ChatSourceRowProps {
  source: PickerSource
  use: SourceUse
  /** Show what reading it costs, while the chat reads too much. */
  showTokens: boolean
  onUseChange: (use: SourceUse | null) => void
}

// The ref lets a removed row fade out while the others close the gap.
const ChatSourceRow = forwardRef<HTMLDivElement, ChatSourceRowProps>(
  ({ source, use, showTokens, onUseChange }, ref) => {
    const [moving, setMoving] = useState(false)
    // Reading a folder in full doesn't need its files to be indexed.
    const showNote = use === 'search' || source.uses.length < 2
    return (
      <motion.div
        ref={ref}
        role='listitem'
        layout='position'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.1 } }}
        transition={{ layout: GLIDE, opacity: { duration: 0.15 } }}
        onLayoutAnimationComplete={() => setMoving(false)}
        className={cn(
          'flex h-9 items-center gap-2.5 rounded-md pr-px pl-2 text-sm hover:bg-accent',
          // The travelling row passes over the ones making room for it.
          moving && 'relative z-10 bg-accent shadow-sm'
        )}
      >
        <SourceIcon kind={source.kind} />
        <span className='min-w-0 flex-1 truncate' title={source.label}>
          {source.label}
        </span>
        {showNote && source.note && <SourceNote note={source.note} />}
        {showTokens && use === 'read' && !!source.tokens && (
          <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
            {`~${formatCompactTokens(source.tokens)}`}
          </span>
        )}
        {source.uses.length > 1 && (
          <UseSwitch
            source={source}
            use={use}
            onChange={(next) => {
              setMoving(true)
              onUseChange(next)
            }}
          />
        )}
        <button
          type='button'
          aria-label={`Remove ${source.label}`}
          onClick={() => onUseChange(null)}
          className='-ml-1.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
        >
          <X className='h-3.5 w-3.5' />
        </button>
      </motion.div>
    )
  }
)
ChatSourceRow.displayName = 'ChatSourceRow'

export default ChatSourceRow
