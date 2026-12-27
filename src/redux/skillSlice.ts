import { createSlice } from '@reduxjs/toolkit'
import { fetchSkills } from './asyncThunks/skill'
import type { SkillState } from './types/skill'

const initialState: SkillState = { skills: [], status: 'idle' }

const skillSlice = createSlice({
  name: 'skill',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSkills.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchSkills.fulfilled, (_, { payload }) => ({
        skills: payload,
        status: 'succeeded',
      }))
      .addCase(fetchSkills.rejected, (state) => {
        state.status = 'failed'
      })
  },
})

export default skillSlice.reducer
