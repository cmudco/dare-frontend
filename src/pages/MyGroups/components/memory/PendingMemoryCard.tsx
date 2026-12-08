import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PendingProposal } from '@/redux/types/groupMemory'
import { formatRelativeDate, formatShortDate } from '@/utils/dateUtils'
import DeclineReasonForm from './DeclineReasonForm'

interface PendingMemoryCardProps {
  proposal: PendingProposal
  /** True while this card's decision is being saved. */
  deciding: boolean
  onApprove: (proposalId: number) => void
  onDecline: (proposalId: number, reason: string) => void
}

/** One memory a member wants to share, waiting for the group owner's answer. */
const PendingMemoryCard = ({
  proposal,
  deciding,
  onApprove,
  onDecline,
}: PendingMemoryCardProps) => {
  const [declining, setDeclining] = useState(false)

  return (
    <li className='rounded-xl border border-border bg-card p-4 shadow-xs'>
      <p className='text-sm leading-relaxed text-foreground'>
        {proposal.content}
      </p>
      <p className='mt-2 text-xs text-muted-foreground'>
        From {proposal.proposedBy} · {formatShortDate(proposal.createdAt)} ·{' '}
        {formatRelativeDate(proposal.createdAt)}
      </p>
      <p className='mt-1 text-xs text-muted-foreground'>
        {proposal.readers} {proposal.readers === 1 ? 'member' : 'members'} will
        be able to read this
      </p>

      {proposal.changedSince && (
        <div
          role='note'
          className='mt-3 flex items-start gap-2 rounded-md border border-border bg-muted p-3 text-xs text-foreground'
        >
          <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0' aria-hidden />
          <p>
            {proposal.proposedBy} changed this memory after sharing it.
            Approving will not share it. They need to share the new text first.
          </p>
        </div>
      )}

      {declining ? (
        <DeclineReasonForm
          memberName={proposal.proposedBy}
          submitting={deciding}
          onConfirm={(reason) => onDecline(proposal.id, reason)}
          onCancel={() => setDeclining(false)}
        />
      ) : (
        <div className='mt-3 flex items-center gap-2'>
          <Button
            size='sm'
            onClick={() => onApprove(proposal.id)}
            disabled={deciding}
          >
            Approve
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setDeclining(true)}
            disabled={deciding}
          >
            Decline
          </Button>
        </div>
      )}
    </li>
  )
}

export default PendingMemoryCard
