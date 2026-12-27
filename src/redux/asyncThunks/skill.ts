import { createAsyncThunk } from '@reduxjs/toolkit'
import { getSkillsAPI } from '@/api/skills'
import { getErrorMessage } from '@/utils/errorHandler'
import type { RootState } from '../store'
import type { Skill } from '../types/skill'

/** The list never changes while the app is open, so it is loaded once. */
export const fetchSkills = createAsyncThunk<
  Skill[],
  void,
  { state: RootState; rejectValue: string }
>(
  'skill/fetchSkills',
  async (_, { rejectWithValue }) => {
    try {
      return await getSkillsAPI()
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
  {
    condition: (_, { getState }) =>
      !['loading', 'succeeded'].includes(getState().skill.status),
  }
)
