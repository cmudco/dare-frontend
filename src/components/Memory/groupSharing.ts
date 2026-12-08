import type { MyProposal } from '@/redux/types/groupMemory'

/** What a memory card needs to offer sharing with the person's group. */
export interface MemoryGroupSharing {
  proposalsByRecordId: Record<string, MyProposal>
  /** The memory being sent for approval, if any. */
  proposingRecordId: string | null
  /** The request being withdrawn, if any. */
  busyProposalId: number | null
  onShare: (recordId: string) => void
  onWithdraw: (proposalId: number) => void
}
