import { Badge } from '@/components/ui/badge'
import { ProposalStatus, type MyProposal } from '@/redux/types/groupMemory'

interface MemoryGroupStatusProps {
  proposal: MyProposal
  withdrawing: boolean
  onWithdraw: (proposalId: number) => void
}

type ShownStatus = Exclude<ProposalStatus, ProposalStatus.WITHDRAWN>

const STATUS_LABEL: Record<ShownStatus, string> = {
  [ProposalStatus.PROPOSED]: 'Waiting for approval',
  [ProposalStatus.ACCEPTED]: 'Shared with your group',
  [ProposalStatus.REJECTED]: 'Declined',
  [ProposalStatus.STALE]: 'Changed after you shared it',
}

/** Where a memory stands with the person's group, under the memory itself. */
const MemoryGroupStatus = ({
  proposal,
  withdrawing,
  onWithdraw,
}: MemoryGroupStatusProps) => {
  if (proposal.status === ProposalStatus.WITHDRAWN) return null

  return (
    <div className='mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground'>
      <Badge
        variant={
          proposal.status === ProposalStatus.ACCEPTED ? 'secondary' : 'gray'
        }
      >
        {STATUS_LABEL[proposal.status]}
      </Badge>
      {proposal.status === ProposalStatus.PROPOSED && (
        <button
          type='button'
          onClick={() => onWithdraw(proposal.id)}
          disabled={withdrawing}
          className='rounded-md px-1.5 py-0.5 font-medium underline underline-offset-2 transition-colors hover:text-foreground disabled:opacity-50'
        >
          Withdraw
        </button>
      )}
      {proposal.status === ProposalStatus.REJECTED && proposal.reason && (
        <span>Reason: {proposal.reason}</span>
      )}
      {proposal.status === ProposalStatus.STALE && (
        <span>Share it again to send the new text.</span>
      )}
    </div>
  )
}

export default MemoryGroupStatus
