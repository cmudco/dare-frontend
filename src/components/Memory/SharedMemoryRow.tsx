import { Button } from '@/components/ui/button'
import type { SharedMemory } from '@/redux/types/groupMemory'
import { formatShortDate } from '@/utils/dateUtils'

interface SharedMemoryRowProps {
  memory: SharedMemory
  removing: boolean
  /** Left out when the person reading may not remove this memory. */
  onRemove?: (memoryId: number) => void
}

/** One memory a group shares: its text, who it came from and who approved it. */
const SharedMemoryRow = ({
  memory,
  removing,
  onRemove,
}: SharedMemoryRowProps) => (
  <li className='rounded-lg border border-border bg-card p-3'>
    <div className='flex items-start justify-between gap-3'>
      <p className='min-w-0 text-sm leading-relaxed text-foreground'>
        {memory.content}
      </p>
      {onRemove && (
        <Button
          variant='ghost'
          size='sm'
          onClick={() => onRemove(memory.id)}
          disabled={removing}
          className='shrink-0 text-muted-foreground'
        >
          Remove
        </Button>
      )}
    </div>
    <p className='mt-2 text-xs text-muted-foreground'>
      Shared by {memory.mine ? 'you' : memory.contributedBy} · Approved by{' '}
      {memory.approvedBy} on {formatShortDate(memory.approvedAt)}
    </p>
  </li>
)

export default SharedMemoryRow
