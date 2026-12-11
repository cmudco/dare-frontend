import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  exportAssessmentTranscriptAPI,
  getAssessmentParticipantsAPI,
  getAssessmentTranscriptAPI,
  getMyAssessmentsAPI,
  getOwnedAssessmentGroupsAPI,
  joinAssessmentAPI,
  saveAssessmentSettingsAPI,
} from '@/api/assessment'
import { triggerBrowserDownload } from '@/utils/download'
import { fetchFeatureFlags } from '../featureFlagsSlice'
import type { RootState } from '../store'
import type {
  AssessmentParticipant,
  AssessmentSettingsInput,
  OwnedAssessmentGroup,
  StudentAssessment,
  TranscriptRow,
} from '../types/assessment'

export interface MyAssessments {
  running: StudentAssessment | null
  upcoming: StudentAssessment[]
  /** Server clock minus this browser's clock, in milliseconds. */
  clockOffsetMs: number
}

export const fetchMyAssessments = createAsyncThunk<
  MyAssessments,
  void,
  { state: RootState; rejectValue: string }
>('assessment/fetchMine', async (_, thunkAPI) => {
  try {
    const { serverTime, running, upcoming } = await getMyAssessmentsAPI()
    const previous = thunkAPI.getState().assessment.running
    if (running?.id !== previous?.id) {
      // The server switches features off for the length of an assessment.
      thunkAPI.dispatch(fetchFeatureFlags())
    }
    return {
      running,
      upcoming,
      clockOffsetMs: Date.parse(serverTime) - Date.now(),
    }
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const joinAssessment = createAsyncThunk<
  StudentAssessment,
  string,
  { state: RootState; rejectValue: string }
>('assessment/join', async (accessCode, thunkAPI) => {
  try {
    const assessment = await joinAssessmentAPI(accessCode)
    await thunkAPI.dispatch(fetchMyAssessments())
    return assessment
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const fetchOwnedAssessmentGroups = createAsyncThunk<
  OwnedAssessmentGroup[],
  void,
  { rejectValue: string }
>('assessment/fetchOwnedGroups', async (_, thunkAPI) => {
  try {
    return await getOwnedAssessmentGroupsAPI()
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const saveAssessmentSettings = createAsyncThunk<
  OwnedAssessmentGroup,
  { groupId: number; settings: AssessmentSettingsInput },
  { rejectValue: string }
>('assessment/saveSettings', async ({ groupId, settings }, thunkAPI) => {
  try {
    return await saveAssessmentSettingsAPI(groupId, settings)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const fetchAssessmentParticipants = createAsyncThunk<
  AssessmentParticipant[],
  number,
  { rejectValue: string }
>('assessment/fetchParticipants', async (groupId, thunkAPI) => {
  try {
    return await getAssessmentParticipantsAPI(groupId)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const fetchAssessmentTranscript = createAsyncThunk<
  TranscriptRow[],
  { groupId: number; studentId: number },
  { rejectValue: string }
>('assessment/fetchTranscript', async ({ groupId, studentId }, thunkAPI) => {
  try {
    return await getAssessmentTranscriptAPI(groupId, studentId)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const exportAssessmentTranscript = createAsyncThunk<
  void,
  { groupId: number; studentId?: number },
  { rejectValue: string }
>('assessment/exportTranscript', async ({ groupId, studentId }, thunkAPI) => {
  try {
    const { blob, filename } = await exportAssessmentTranscriptAPI(
      groupId,
      studentId
    )
    triggerBrowserDownload(blob, filename)
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})
