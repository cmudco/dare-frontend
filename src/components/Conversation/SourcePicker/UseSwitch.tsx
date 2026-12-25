import { motion } from 'framer-motion'
import { BookOpen, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PickerSource, SourceUse } from './types'

const OPTIONS = [
  { use: 'search', Icon: Search },
  { use: 'read', Icon: BookOpen },
] as const

interface UseSwitchProps {
  source: PickerSource
  use: SourceUse
  onChange: (use: SourceUse) => void
}

/** Sends a source to the other section; a click anywhere on it switches. */
const UseSwitch = ({ source, use, onChange }: UseSwitchProps) => {
  const isRead = use === 'read'
  return (
    <button
      type='button'
      role='switch'
      aria-checked={isRead}
      aria-label={`Read ${source.label} in full (full context)`}
      title={isRead ? 'Search instead' : 'Read in full instead (full context)'}
      onClick={() => onChange(isRead ? 'search' : 'read')}
      className='group/switch flex shrink-0 cursor-pointer rounded-md bg-muted p-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
    >
      {OPTIONS.map(({ use: option, Icon }) => (
        <span
          key={option}
          className='relative flex h-6 w-7 items-center justify-center pointer-coarse:h-8 pointer-coarse:w-9'
        >
          {option === use && (
            <motion.span
              layoutId={`source-use-${source.key}`}
              transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              className='absolute inset-0 rounded-[5px] bg-background shadow-xs'
            />
          )}
          <Icon
            className={cn(
              'relative h-3.5 w-3.5 transition-colors',
              option === use
                ? 'text-foreground'
                : 'text-muted-foreground group-hover/switch:text-foreground'
            )}
          />
        </span>
      ))}
    </button>
  )
}

export default UseSwitch
