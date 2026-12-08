import { createSelector, createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'
import type {
  GroupMemoryLoadStatus,
  MemoryGroup,
  MyProposal,
  ReviewGroup,
  SharedMemory,
} from './types/groupMemory'
import {
  decideGroupProposal,
  fetchGroupMemoryReview,
  fetchMyGroupProposals,
  fetchSharedGroupMemory,
  proposeGroupMemory,
  removeSharedGroupMemory,
  withdrawGroupProposal,
} from './asyncThunks/groupMemory'
import { userLogin, userLogout } from './asyncThunks/user'

interface GroupMemoryState {
  /** The group the person is a member of; null when they have none. */
  group: MemoryGroup | null
  memories: SharedMemory[]
  sharedStatus: GroupMemoryLoadStatus
  /** The person's own requests to share, newest first. */
  proposals: MyProposal[]
  /** One entry per group the person owns. */
  reviewGroups: ReviewGroup[]
  reviewStatus: GroupMemoryLoadStatus
  /** The memory being sent for approval, if any. */
  proposingRecordId: string | null
  /** The request being withdrawn or decided, if any. */
  busyProposalId: number | null
  removingMemoryId: number | null
  error: string | null
}

const initialState: GroupMemoryState = {
  group: null,
  memories: [],
  sharedStatus: 'idle',
  proposals: [],
  reviewGroups: [],
  reviewStatus: 'idle',
  proposingRecordId: null,
  busyProposalId: null,
  removingMemoryId: null,
  error: null,
}

const groupMemorySlice = createSlice({
  name: 'groupMemory',
  initialState,
  reducers: {
    clearGroupMemoryError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(userLogout.fulfilled, () => initialState)
      .addCase(userLogin.pending, () => initialState)
      // A refresh keeps what is on screen; only the first load shows a skeleton.
      .addCase(fetchSharedGroupMemory.pending, (state) => {
        if (state.sharedStatus !== 'succeeded') state.sharedStatus = 'loading'
      })
      .addCase(fetchSharedGroupMemory.fulfilled, (state, action) => {
        state.group = action.payload.group
        state.memories = action.payload.memories
        state.sharedStatus = 'succeeded'
      })
      .addCase(fetchSharedGroupMemory.rejected, (state) => {
        state.sharedStatus = 'failed'
      })
      .addCase(fetchMyGroupProposals.fulfilled, (state, action) => {
        state.proposals = action.payload
      })
      .addCase(fetchGroupMemoryReview.pending, (state) => {
        if (state.reviewStatus !== 'succeeded') state.reviewStatus = 'loading'
      })
      .addCase(fetchGroupMemoryReview.fulfilled, (state, action) => {
        state.reviewGroups = action.payload
        state.reviewStatus = 'succeeded'
      })
      .addCase(fetchGroupMemoryReview.rejected, (state) => {
        state.reviewStatus = 'failed'
      })
      .addCase(proposeGroupMemory.pending, (state, action) => {
        state.proposingRecordId = action.meta.arg
        state.error = null
      })
      .addCase(proposeGroupMemory.fulfilled, (state) => {
        state.proposingRecordId = null
      })
      .addCase(proposeGroupMemory.rejected, (state, action) => {
        state.proposingRecordId = null
        state.error = action.payload as string
      })
      .addCase(withdrawGroupProposal.pending, (state, action) => {
        state.busyProposalId = action.meta.arg
        state.error = null
      })
      .addCase(withdrawGroupProposal.fulfilled, (state) => {
        state.busyProposalId = null
      })
      .addCase(withdrawGroupProposal.rejected, (state, action) => {
        state.busyProposalId = null
        state.error = action.payload as string
      })
      .addCase(decideGroupProposal.pending, (state, action) => {
        state.busyProposalId = action.meta.arg.id
        state.error = null
      })
      .addCase(decideGroupProposal.fulfilled, (state) => {
        state.busyProposalId = null
      })
      .addCase(decideGroupProposal.rejected, (state, action) => {
        state.busyProposalId = null
        state.error = action.payload as string
      })
      .addCase(removeSharedGroupMemory.pending, (state, action) => {
        state.removingMemoryId = action.meta.arg
        state.error = null
      })
      .addCase(removeSharedGroupMemory.fulfilled, (state) => {
        state.removingMemoryId = null
      })
      .addCase(removeSharedGroupMemory.rejected, (state, action) => {
        state.removingMemoryId = null
        state.error = action.payload as string
      })
  },
})

export const { clearGroupMemoryError } = groupMemorySlice.actions

export const selectMemoryGroup = (state: RootState) => state.groupMemory.group
export const selectSharedMemories = (state: RootState) =>
  state.groupMemory.memories
export const selectSharedMemoryStatus = (state: RootState) =>
  state.groupMemory.sharedStatus
export const selectGroupMemoryReviewStatus = (state: RootState) =>
  state.groupMemory.reviewStatus
export const selectProposingRecordId = (state: RootState) =>
  state.groupMemory.proposingRecordId
export const selectBusyProposalId = (state: RootState) =>
  state.groupMemory.busyProposalId
export const selectRemovingMemoryId = (state: RootState) =>
  state.groupMemory.removingMemoryId
export const selectGroupMemoryError = (state: RootState) =>
  state.groupMemory.error

export const selectGroupMemoryReview =
  (groupId: number) => (state: RootState) =>
    state.groupMemory.reviewGroups.find(
      (review) => review.group.id === groupId
    ) ?? null

/** Each memory's most recent request to share, keyed by the memory's id. */
export const selectLatestProposalByRecordId = createSelector(
  (state: RootState) => state.groupMemory.proposals,
  (proposals) => {
    const latest: Record<string, MyProposal> = {}
    for (const proposal of proposals) {
      latest[proposal.recordId] ??= proposal
    }
    return latest
  }
)

export default groupMemorySlice.reducer
