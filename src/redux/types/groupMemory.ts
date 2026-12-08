/** Where one request to share a memory with a group stands. */
export enum ProposalStatus {
  PROPOSED = 'proposed',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  STALE = 'stale',
  WITHDRAWN = 'withdrawn',
}

/** What a group's owner can answer. */
export enum ProposalDecision {
  ACCEPT = 'accept',
  REJECT = 'reject',
}

/** Lifecycle of a request that loads group memory. */
export type GroupMemoryLoadStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface MemoryGroup {
  id: number
  name: string
  memberCount: number
}

/** One memory every member of a group can read. */
export interface SharedMemory {
  id: number
  content: string
  memoryType: string
  contributedBy: string
  approvedBy: string
  approvedAt: string
  /** True when the person asking contributed it. */
  mine: boolean
}

/** A member's own request to share one of their memories. */
export interface MyProposal {
  id: number
  recordId: string
  /** The text as it read when it was sent for approval. */
  content: string
  status: ProposalStatus
  reason: string
  groupName: string
  createdAt: string
  decidedAt: string | null
}

/** A request waiting for the group owner's answer. */
export interface PendingProposal {
  id: number
  content: string
  memoryType: string
  proposedBy: string
  createdAt: string
  /** The member rewrote the memory after sending it; approving shares nothing. */
  changedSince: boolean
  /** How many members would be able to read it. */
  readers: number
}

/** The group a member belongs to, with what is shared in it. */
export interface SharedGroupMemory {
  group: MemoryGroup | null
  memories: SharedMemory[]
}

/** One owned group: what waits for the owner and what is already shared. */
export interface ReviewGroup {
  group: MemoryGroup
  pending: PendingProposal[]
  memories: SharedMemory[]
}

export interface ProposalDecisionInput {
  id: number
  decision: ProposalDecision
  reason?: string
}

export interface ProposalDecisionResult {
  id: number
  status: ProposalStatus
  reason: string
}
