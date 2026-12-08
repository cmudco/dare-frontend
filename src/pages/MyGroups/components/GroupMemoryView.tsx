import { useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import { SharedMemoryRow } from '@/components/Memory'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  decideGroupProposal,
  fetchGroupMemoryReview,
  removeSharedGroupMemory,
} from '@/redux/asyncThunks/groupMemory'
import {
  clearGroupMemoryError,
  selectBusyProposalId,
  selectGroupMemoryError,
  selectGroupMemoryReview,
  selectGroupMemoryReviewStatus,
  selectRemovingMemoryId,
} from '@/redux/groupMemorySlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { OwnedGroupResponse } from '@/redux/types/billing'
import { ProposalDecision, ProposalStatus } from '@/redux/types/groupMemory'
import { toast } from '@/utils/toast'
import PendingMemoryCard from './memory/PendingMemoryCard'

interface GroupMemoryViewProps {
  group: OwnedGroupResponse
}

/** A group's memory for its owner: what waits for an answer, then what is shared. */
const GroupMemoryView = ({ group }: GroupMemoryViewProps) => {
  const dispatch = useAppDispatch()
  const review = useAppSelector(selectGroupMemoryReview(group.id))
  const status = useAppSelector(selectGroupMemoryReviewStatus)
  const busyProposalId = useAppSelector(selectBusyProposalId)
  const removingMemoryId = useAppSelector(selectRemovingMemoryId)
  const error = useAppSelector(selectGroupMemoryError)
  const pending = review?.pending ?? []
  const memories = review?.memories ?? []

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearGroupMemoryError())
    }
  }, [dispatch, error])

  const handleDecide = async (
    id: number,
    decision: ProposalDecision,
    reason?: string
  ) => {
    const result = await dispatch(decideGroupProposal({ id, decision, reason }))
    if (decideGroupProposal.fulfilled.match(result)) {
      const outcome = result.payload.status
      if (outcome === ProposalStatus.ACCEPTED) {
        toast.success(`Shared with ${group.accessCode}`)
      } else if (outcome === ProposalStatus.REJECTED) {
        toast.success('Declined. Nothing was shared.')
      } else if (outcome === ProposalStatus.STALE) {
        toast.info(
          'Nothing was shared. The member changed this memory after sharing it, so they need to share the new text first.'
        )
      }
    }
    // A refused decision usually means the list on screen is out of date.
    dispatch(fetchGroupMemoryReview())
  }

  const handleRemove = async (memoryId: number) => {
    const result = await dispatch(removeSharedGroupMemory(memoryId))
    if (removeSharedGroupMemory.fulfilled.match(result)) {
      toast.success('Removed from group memory')
      dispatch(fetchGroupMemoryReview())
    }
  }

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader>
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div className='space-y-1.5'>
              <CardTitle className='text-lg font-medium'>
                Waiting for your decision
              </CardTitle>
              <CardDescription>
                Memories that members want to share with {group.accessCode}.
                Nothing is shared until you approve it.
              </CardDescription>
            </div>
            <Button
              variant='outline'
              size='sm'
              onClick={() => dispatch(fetchGroupMemoryReview())}
              disabled={status === 'loading'}
            >
              <RefreshCw className='mr-1.5 h-3.5 w-3.5' aria-hidden />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {status === 'loading' && <Skeleton className='h-24 w-full' />}
          {status === 'failed' && (
            <p role='alert' className='text-sm text-destructive'>
              Could not load this group&apos;s memory. Use Refresh to try again.
            </p>
          )}
          {status === 'succeeded' && pending.length === 0 && (
            <p className='text-sm text-muted-foreground'>
              Nothing is waiting for your decision.
            </p>
          )}
          {status === 'succeeded' && pending.length > 0 && (
            <ul className='space-y-3'>
              {pending.map((proposal) => (
                <PendingMemoryCard
                  key={proposal.id}
                  proposal={proposal}
                  deciding={busyProposalId === proposal.id}
                  onApprove={(id) => handleDecide(id, ProposalDecision.ACCEPT)}
                  onDecline={(id, reason) =>
                    handleDecide(id, ProposalDecision.REJECT, reason)
                  }
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className='text-lg font-medium'>
            Shared with this group
          </CardTitle>
          <CardDescription>
            Every member of {group.accessCode} can read these.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === 'loading' && <Skeleton className='h-24 w-full' />}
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
                  onRemove={handleRemove}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default GroupMemoryView
