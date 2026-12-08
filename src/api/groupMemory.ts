import { baseRequest } from '@/utils/requests'
import { METHOD } from '@/utils/constants/requests'
import type {
  MyProposal,
  ProposalDecisionInput,
  ProposalDecisionResult,
  ReviewGroup,
  SharedGroupMemory,
} from '@/redux/types/groupMemory'

export const getSharedGroupMemoryAPI = async (): Promise<SharedGroupMemory> =>
  await baseRequest<SharedGroupMemory>({
    url: 'api/memory/v2/group/shared/',
    method: METHOD.GET,
  })

export const removeSharedGroupMemoryAPI = async (id: number): Promise<void> => {
  await baseRequest<void>({
    url: `api/memory/v2/group/shared/${id}/`,
    method: METHOD.DELETE,
  })
}

export const getMyGroupProposalsAPI = async (): Promise<MyProposal[]> =>
  await baseRequest<MyProposal[]>({
    url: 'api/memory/v2/group/proposals/',
    method: METHOD.GET,
  })

export const proposeGroupMemoryAPI = async (
  recordId: string
): Promise<MyProposal> =>
  await baseRequest<MyProposal>({
    url: 'api/memory/v2/group/proposals/',
    method: METHOD.POST,
    data: { recordId },
  })

export const withdrawGroupProposalAPI = async (
  id: number
): Promise<MyProposal> =>
  await baseRequest<MyProposal>({
    url: `api/memory/v2/group/proposals/${id}/withdraw/`,
    method: METHOD.POST,
  })

export const getGroupMemoryReviewAPI = async (): Promise<ReviewGroup[]> =>
  await baseRequest<ReviewGroup[]>({
    url: 'api/memory/v2/group/review/',
    method: METHOD.GET,
  })

export const decideGroupProposalAPI = async ({
  id,
  decision,
  reason,
}: ProposalDecisionInput): Promise<ProposalDecisionResult> =>
  await baseRequest<ProposalDecisionResult>({
    url: `api/memory/v2/group/review/${id}/decide/`,
    method: METHOD.POST,
    data: reason ? { decision, reason } : { decision },
  })
