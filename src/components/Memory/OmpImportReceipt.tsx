/**
 * OmpImportReceipt
 *
 * What an import did, memory by memory: how many were stored, already here
 * or left out, why, and which ones.
 */
import { useMemo } from 'react'
import { ChevronRight, Loader2 } from 'lucide-react'
import type { OmpImportRun, OmpReceiptEntry } from '@/redux/types/memory'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { DialogFooter } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type Bucket = 'stored' | 'here' | 'left'

const BUCKETS: { key: Bucket; label: string; color: string }[] = [
  { key: 'stored', label: 'stored as held', color: 'bg-primary' },
  { key: 'here', label: 'already here', color: 'bg-muted-foreground/40' },
  { key: 'left', label: 'left out', color: 'bg-destructive' },
]

const bucketOf = (entry: OmpReceiptEntry): Bucket => {
  if (entry.status === 'accepted' || entry.status === 'transformed')
    return 'stored'
  return entry.status === 'unchanged' ? 'here' : 'left'
}

/** What a group of entries with no reason of their own has in common. */
const DEFAULT_REASON: Record<
  OmpReceiptEntry['kind'],
  Record<Bucket, string>
> = {
  memory: {
    stored: 'Stored as held. Not used in chat until you release it.',
    here: 'Already here, so nothing changed.',
    left: 'Left out.',
  },
  tombstone: {
    stored: 'Forget marker recorded. That memory cannot be imported later.',
    here: 'Forget marker already recorded.',
    left: 'Forget marker left out.',
  },
}

interface Group {
  bucket: Bucket
  reason: string
  entries: OmpReceiptEntry[]
}

/** Entries that share an outcome and a reason, largest group first per outcome. */
const groupEntries = (entries: OmpReceiptEntry[]): Group[] => {
  const groups = new Map<string, Group>()
  for (const entry of entries) {
    const bucket = bucketOf(entry)
    const reason = entry.reason || DEFAULT_REASON[entry.kind][bucket]
    const key = `${bucket}|${reason}`
    const group = groups.get(key) ?? { bucket, reason, entries: [] }
    group.entries.push(entry)
    groups.set(key, group)
  }
  const order = BUCKETS.map((bucket) => bucket.key)
  return [...groups.values()].sort(
    (a, b) =>
      order.indexOf(a.bucket) - order.indexOf(b.bucket) ||
      b.entries.length - a.entries.length
  )
}

interface OmpImportReceiptProps {
  run: OmpImportRun
  releasing: boolean
  onDone: () => void
  onRelease: () => void
}

const OmpImportReceipt = ({
  run,
  releasing,
  onDone,
  onRelease,
}: OmpImportReceiptProps) => {
  const groups = useMemo(() => groupEntries(run.entries), [run.entries])
  const counts: Record<Bucket, number> = {
    stored: run.counts.accepted + run.counts.transformed,
    here: run.counts.unchanged,
    left: run.counts.rejected + run.counts.omitted,
  }
  const total = counts.stored + counts.here + counts.left
  const colorOf = (bucket: Bucket) =>
    BUCKETS.find((item) => item.key === bucket)?.color

  return (
    <div className='space-y-3' data-testid='omp-receipt'>
      <p className='text-xs text-muted-foreground'>
        {total} {total === 1 ? 'memory' : 'memories'} from{' '}
        <span className='font-mono'>{run.origin}</span>
      </p>

      {total > 0 && (
        <div
          className='flex h-2.5 overflow-hidden rounded-full bg-muted'
          role='img'
          aria-label={BUCKETS.map(
            (bucket) => `${counts[bucket.key]} ${bucket.label}`
          ).join(', ')}
        >
          {BUCKETS.map((bucket) => (
            <div
              key={bucket.key}
              className={bucket.color}
              style={{ width: `${(counts[bucket.key] / total) * 100}%` }}
            />
          ))}
        </div>
      )}

      <div className='grid grid-cols-3 gap-2'>
        {BUCKETS.map((bucket) => (
          <div
            key={bucket.key}
            className='rounded-lg border border-border bg-muted/30 p-3'
          >
            <p className='text-lg font-medium'>{counts[bucket.key]}</p>
            <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>
              <span className={cn('h-2 w-2 rounded-sm', bucket.color)} />
              {bucket.label}
            </p>
          </div>
        ))}
      </div>

      <ul className='max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border'>
        {groups.map((group) => (
          <li key={`${group.bucket}|${group.reason}`}>
            <Collapsible>
              <CollapsibleTrigger className='group flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-muted/40'>
                <ChevronRight className='mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-90' />
                <span
                  className={cn(
                    'mt-1 h-2 w-2 shrink-0 rounded-sm',
                    colorOf(group.bucket)
                  )}
                />
                <span className='w-8 shrink-0 font-medium tabular-nums'>
                  {group.entries.length}
                </span>
                <span className='text-muted-foreground'>{group.reason}</span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul className='max-h-40 space-y-1 overflow-y-auto px-3 pb-2 pl-[3.75rem] text-xs'>
                  {group.entries.map((entry) => (
                    <li
                      key={`${entry.kind}|${entry.origin}|${entry.identifier}`}
                      className={cn('truncate', !entry.label && 'font-mono')}
                      title={entry.label || entry.identifier}
                    >
                      {entry.label || entry.identifier}
                    </li>
                  ))}
                </ul>
              </CollapsibleContent>
            </Collapsible>
          </li>
        ))}
      </ul>

      {run.held > 0 && (
        <p className='text-xs text-muted-foreground'>
          Held memories are listed on this page but are not used in chat until
          you release them. Ones labelled health or third-party are always
          released one at a time.
        </p>
      )}
      <DialogFooter>
        <Button variant='outline' onClick={onDone}>
          {run.held > 0 ? 'Review them first' : 'Done'}
        </Button>
        {run.held > 0 && (
          <Button onClick={onRelease} disabled={releasing}>
            {releasing && <Loader2 className='h-4 w-4 animate-spin' />}
            Release all {run.held}
          </Button>
        )}
      </DialogFooter>
    </div>
  )
}

export default OmpImportReceipt
