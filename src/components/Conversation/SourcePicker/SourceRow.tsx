import { Check, Plus, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import SourceIcon from './SourceIcon'
import SourceNote from './SourceNote'
import type { PickerSource } from './types'

const addedOn = (date: string) => {
  const added = new Date(date)
  const sameYear = added.getFullYear() === new Date().getFullYear()
  return added.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  })
}

interface SourceRowProps {
  source: PickerSource
  picked: boolean
  showDate: boolean
  onToggle: () => void
}

const SourceRow = ({ source, picked, showDate, onToggle }: SourceRowProps) => {
  const blocked = source.uses.length === 0
  // A picked file that later failed must still be removable.
  const clickable = !blocked || picked
  return (
    <div
      className={cn(
        'group relative flex h-9 items-center gap-2.5 rounded-md px-2 text-sm transition-colors',
        clickable && 'hover:bg-accent'
      )}
    >
      <SourceIcon kind={source.kind} />
      <button
        type='button'
        role='checkbox'
        aria-checked={picked}
        aria-disabled={!clickable}
        title={source.label}
        data-source-row
        onClick={() => clickable && onToggle()}
        className={cn(
          'min-w-0 flex-1 truncate text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset',
          clickable ? 'cursor-pointer' : 'cursor-default text-muted-foreground'
        )}
      >
        {source.label}
      </button>
      {source.shared && (
        <span title='Shared by the chat owner' className='shrink-0'>
          <Users
            aria-label='Shared by the chat owner'
            className='h-3.5 w-3.5 text-muted-foreground'
          />
        </span>
      )}
      {source.note && (
        // Above the row's own click area, so its link can be used.
        <span className='relative z-10 flex'>
          <SourceNote note={source.note} />
        </span>
      )}
      {!blocked && source.size && (
        <span
          className={cn(
            'max-w-32 shrink-0 truncate text-xs text-muted-foreground tabular-nums',
            showDate && source.date && 'hidden @3xl:inline'
          )}
        >
          {source.size}
        </span>
      )}
      {showDate && (
        <span
          className={cn(
            'min-w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums',
            source.note && 'hidden @3xl:inline'
          )}
        >
          {source.date && addedOn(source.date)}
        </span>
      )}
      <span className='flex w-4 shrink-0 justify-center'>
        {picked ? (
          <Check className='h-4 w-4 text-primary' />
        ) : (
          !blocked && (
            <Plus className='h-4 w-4 text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100' />
          )
        )}
      </span>
    </div>
  )
}

export default SourceRow
