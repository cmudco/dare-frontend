import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  GroupMemoryLoadStatus,
  MemoryGroup,
  SharedMemory,
} from '@/redux/types/groupMemory'
import SharedMemoryRow from './SharedMemoryRow'

interface GroupMemorySheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  group: MemoryGroup
  memories: SharedMemory[]
  status: GroupMemoryLoadStatus
  /** The memory being removed, if any. */
  removingMemoryId: number | null
  onRemove: (memoryId: number) => void
}

/** What the person's group shares, read in a panel beside their own memory. */
const GroupMemorySheet = ({
  open,
  onOpenChange,
  group,
  memories,
  status,
  removingMemoryId,
  onRemove,
}: GroupMemorySheetProps) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent
      side='right'
      className='flex w-full flex-col gap-0 p-0 sm:max-w-xl'
    >
      <SheetHeader className='border-b border-border p-6'>
        <SheetTitle>Group memory</SheetTitle>
        <SheetDescription>
          {group.name} · {group.memberCount}{' '}
          {group.memberCount === 1 ? 'member' : 'members'}. Everyone in this
          group can read these memories.
        </SheetDescription>
      </SheetHeader>
      <div className='min-h-0 flex-1 overflow-y-auto p-6'>
        {status === 'loading' && <Skeleton className='h-24 w-full' />}
        {status === 'failed' && (
          <p role='alert' className='text-sm text-destructive'>
            Could not load the group&apos;s memory. Close this panel and open it
            again.
          </p>
        )}
        {status === 'succeeded' && memories.length === 0 && (
          <p className='text-sm text-muted-foreground'>
            Nothing is shared with this group yet.
          </p>
        )}
        {status === 'succeeded' && memories.length > 0 && (
          <ul className='space-y-2'>
            {memories.map((memory) => (
              <SharedMemoryRow
                key={memory.id}
                memory={memory}
                removing={removingMemoryId === memory.id}
                onRemove={memory.mine ? onRemove : undefined}
              />
            ))}
          </ul>
        )}
      </div>
    </SheetContent>
  </Sheet>
)

export default GroupMemorySheet
