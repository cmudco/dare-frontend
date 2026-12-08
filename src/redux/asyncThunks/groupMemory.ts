import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  decideGroupProposalAPI,
  getGroupMemoryReviewAPI,
  getMyGroupProposalsAPI,
  getSharedGroupMemoryAPI,
  proposeGroupMemoryAPI,
  removeSharedGroupMemoryAPI,
  withdrawGroupProposalAPI,
} from '@/api/groupMemory'
import type {
  MyProposal,
  ProposalDecisionInput,
  ProposalDecisionResult,
  ReviewGroup,
  SharedGroupMemory,
} from '../types/groupMemory'

export const fetchSharedGroupMemory = createAsyncThunk<
  SharedGroupMemory,
  void,
  { rejectValue: string }
>('groupMemory/fetchShared', async (_, thunkAPI) => {
  try {
    return await getSharedGroupMemoryAPI()
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const removeSharedGroupMemory = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>('groupMemory/removeShared', async (id, thunkAPI) => {
  try {
    await removeSharedGroupMemoryAPI(id)
    return id
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const fetchMyGroupProposals = createAsyncThunk<
  MyProposal[],
  void,
  { rejectValue: string }
>('groupMemory/fetchMyProposals', async (_, thunkAPI) => {
  try {
    return await getMyGroupProposalsAPI()
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const proposeGroupMemory = createAsyncThunk<
  MyProposal,
  string,
  { rejectValue: string }
>('groupMemory/propose', async (recordId, thunkAPI) => {
  try {
    return await proposeGroupMemoryAPI(recordId)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const withdrawGroupProposal = createAsyncThunk<
  MyProposal,
  number,
  { rejectValue: string }
>('groupMemory/withdraw', async (id, thunkAPI) => {
  try {
    return await withdrawGroupProposalAPI(id)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const fetchGroupMemoryReview = createAsyncThunk<
  ReviewGroup[],
  void,
  { rejectValue: string }
>('groupMemory/fetchReview', async (_, thunkAPI) => {
  try {
    return await getGroupMemoryReviewAPI()
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const decideGroupProposal = createAsyncThunk<
  ProposalDecisionResult,
  ProposalDecisionInput,
  { rejectValue: string }
>('groupMemory/decide', async (input, thunkAPI) => {
  try {
    return await decideGroupProposalAPI(input)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})
