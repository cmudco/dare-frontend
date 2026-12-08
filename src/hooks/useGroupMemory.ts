import { useEffect } from 'react'
import type { MemoryGroupSharing } from '@/components/Memory/groupSharing'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import {
  fetchMyGroupProposals,
  fetchSharedGroupMemory,
  proposeGroupMemory,
  removeSharedGroupMemory,
  withdrawGroupProposal,
} from '@/redux/asyncThunks/groupMemory'
import {
  clearGroupMemoryError,
  selectBusyProposalId,
  selectGroupMemoryError,
  selectLatestProposalByRecordId,
  selectMemoryGroup,
  selectProposingRecordId,
  selectRemovingMemoryId,
  selectSharedMemories,
  selectSharedMemoryStatus,
} from '@/redux/groupMemorySlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type {
  GroupMemoryLoadStatus,
  MemoryGroup,
  SharedMemory,
} from '@/redux/types/groupMemory'
import { toast } from '@/utils/toast'

interface GroupMemory {
  group: MemoryGroup
  memories: SharedMemory[]
  status: GroupMemoryLoadStatus
  removingMemoryId: number | null
  sharing: MemoryGroupSharing
  refresh: () => void
  remove: (memoryId: number) => void
}

/**
 * The member's side of group memory: what their group shares and where each
 * of their own memories stands. Null when the feature is off or the person
 * has no group, and then nothing is requested.
 */
export const useGroupMemory = (): GroupMemory | null => {
  const dispatch = useAppDispatch()
  const enabled = useFeatureFlag('enableGroupMemory')
  const group = useAppSelector(selectMemoryGroup)
  const memories = useAppSelector(selectSharedMemories)
  const status = useAppSelector(selectSharedMemoryStatus)
  const proposalsByRecordId = useAppSelector(selectLatestProposalByRecordId)
  const proposingRecordId = useAppSelector(selectProposingRecordId)
  const busyProposalId = useAppSelector(selectBusyProposalId)
  const removingMemoryId = useAppSelector(selectRemovingMemoryId)
  const error = useAppSelector(selectGroupMemoryError)
  const groupId = group?.id

  useEffect(() => {
    if (enabled) dispatch(fetchSharedGroupMemory())
  }, [dispatch, enabled])

  useEffect(() => {
    if (enabled && groupId !== undefined) dispatch(fetchMyGroupProposals())
  }, [dispatch, enabled, groupId])

  useEffect(() => {
    if (enabled && error) {
      toast.error(error)
      dispatch(clearGroupMemoryError())
    }
  }, [dispatch, enabled, error])

  if (!enabled || !group) return null

  const share = async (recordId: string) => {
    const result = await dispatch(proposeGroupMemory(recordId))
    if (proposeGroupMemory.fulfilled.match(result)) {
      toast.success('Sent to your group owner for approval')
      dispatch(fetchMyGroupProposals())
    }
  }

  const withdraw = async (proposalId: number) => {
    const result = await dispatch(withdrawGroupProposal(proposalId))
    if (withdrawGroupProposal.fulfilled.match(result)) {
      toast.success('Withdrawn. Nothing was shared.')
      dispatch(fetchMyGroupProposals())
    }
  }

  const remove = async (memoryId: number) => {
    const result = await dispatch(removeSharedGroupMemory(memoryId))
    if (removeSharedGroupMemory.fulfilled.match(result)) {
      toast.success('Removed from group memory')
      dispatch(fetchSharedGroupMemory())
      dispatch(fetchMyGroupProposals())
    }
  }

  return {
    group,
    memories,
    status,
    removingMemoryId,
    sharing: {
      proposalsByRecordId,
      proposingRecordId,
      busyProposalId,
      onShare: share,
      onWithdraw: withdraw,
    },
    refresh: () => dispatch(fetchSharedGroupMemory()),
    remove,
  }
}
