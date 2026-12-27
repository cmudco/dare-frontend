import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'
import type {
  AssessmentFeature,
  AssessmentParticipant,
  AssessmentSettings,
  StudentAssessment,
  TranscriptRow,
} from './types/assessment'
import {
  fetchAssessmentParticipants,
  fetchAssessmentTranscript,
  fetchMyAssessments,
  fetchOwnedAssessmentGroups,
  saveAssessmentSettings,
} from './asyncThunks/assessment'
import { userLogin, userLogout } from './asyncThunks/user'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface AssessmentState {
  /** The assessment locking this account right now. The server decides it. */
  running: StudentAssessment | null
  /** Assessments still to start, soonest first. */
  upcoming: StudentAssessment[]
  /** Server clock minus this browser's clock, so countdowns follow the server. */
  clockOffsetMs: number
  /** False until the first answer arrives; the signed-in app waits for it. */
  loaded: boolean
  /** Whether the rules panel takes the chat list's place. */
  rulesOpen: boolean
  /** Settings of each owned group; null for a group that never had any. */
  settingsByGroupId: Record<number, AssessmentSettings | null>
  settingsStatus: RequestStatus
  participants: AssessmentParticipant[]
  participantsStatus: RequestStatus
  transcript: TranscriptRow[]
  transcriptStatus: RequestStatus
}

const initialState: AssessmentState = {
  running: null,
  upcoming: [],
  clockOffsetMs: 0,
  loaded: false,
  rulesOpen: true,
  settingsByGroupId: {},
  settingsStatus: 'idle',
  participants: [],
  participantsStatus: 'idle',
  transcript: [],
  transcriptStatus: 'idle',
}

const assessmentSlice = createSlice({
  name: 'assessment',
  initialState,
  reducers: {
    openAssessmentRules(state) {
      state.rulesOpen = true
    },
    closeAssessmentRules(state) {
      state.rulesOpen = false
    },
  },
  extraReducers: (builder) => {
    builder
      // Reset once the account is gone, not while it signs out: clearing
      // `loaded` any earlier makes the app ask again with a dying token.
      .addCase(userLogout.pending, () => initialState)
      .addCase(userLogin.pending, () => initialState)
      .addCase(fetchMyAssessments.fulfilled, (state, action) => {
        const { running, upcoming, clockOffsetMs } = action.payload
        if (running?.id !== state.running?.id) {
          // A student sees the rules first whenever an assessment begins.
          state.rulesOpen = true
        }
        state.running = running
        state.upcoming = upcoming
        state.clockOffsetMs = clockOffsetMs
        state.loaded = true
      })
      // Unlocked is the safe guess for the browser: the server still refuses
      // anything an assessment locks.
      .addCase(fetchMyAssessments.rejected, (state) => {
        state.loaded = true
      })
      .addCase(fetchOwnedAssessmentGroups.pending, (state) => {
        state.settingsStatus = 'loading'
      })
      .addCase(fetchOwnedAssessmentGroups.fulfilled, (state, action) => {
        state.settingsByGroupId = Object.fromEntries(
          action.payload.map((group) => [group.id, group.assessment])
        )
        state.settingsStatus = 'succeeded'
      })
      .addCase(fetchOwnedAssessmentGroups.rejected, (state) => {
        state.settingsStatus = 'failed'
      })
      .addCase(saveAssessmentSettings.fulfilled, (state, action) => {
        state.settingsByGroupId[action.payload.id] = action.payload.assessment
      })
      .addCase(fetchAssessmentParticipants.pending, (state) => {
        state.participants = []
        state.transcript = []
        state.transcriptStatus = 'idle'
        state.participantsStatus = 'loading'
      })
      .addCase(fetchAssessmentParticipants.fulfilled, (state, action) => {
        state.participants = action.payload
        state.participantsStatus = 'succeeded'
      })
      .addCase(fetchAssessmentParticipants.rejected, (state) => {
        state.participantsStatus = 'failed'
      })
      .addCase(fetchAssessmentTranscript.pending, (state) => {
        state.transcript = []
        state.transcriptStatus = 'loading'
      })
      .addCase(fetchAssessmentTranscript.fulfilled, (state, action) => {
        state.transcript = action.payload
        state.transcriptStatus = 'succeeded'
      })
      .addCase(fetchAssessmentTranscript.rejected, (state) => {
        state.transcriptStatus = 'failed'
      })
  },
})

export const { openAssessmentRules, closeAssessmentRules } =
  assessmentSlice.actions

export const selectRunningAssessment = (state: RootState) =>
  state.assessment.running
export const selectIsAssessmentLocked = (state: RootState) =>
  state.assessment.running !== null
export const selectUpcomingAssessments = (state: RootState) =>
  state.assessment.upcoming
export const selectAssessmentsLoaded = (state: RootState) =>
  state.assessment.loaded
export const selectClockOffsetMs = (state: RootState) =>
  state.assessment.clockOffsetMs
export const selectAssessmentRulesOpen = (state: RootState) =>
  state.assessment.rulesOpen

/** The moment the lock next changes: the running assessment's end, else the next start. */
export const selectNextAssessmentBoundary = (state: RootState) =>
  state.assessment.running?.endsAt ??
  state.assessment.upcoming[0]?.startsAt ??
  null

/** True unless a running assessment leaves `feature` switched off. */
export const selectAssessmentAllows =
  (feature: AssessmentFeature) => (state: RootState) =>
    state.assessment.running === null ||
    state.assessment.running.allowedFeatures.includes(feature)

/**
 * Whether the open chat takes no messages because of an assessment: it
 * belongs to one that has ended, or it sits outside the one now running.
 */
export const selectActiveChatClosedByAssessment = (state: RootState) => {
  const chat = state.conversation.activeConversation
  if (!chat) return false
  return (chat.assessment ?? null) !== (state.assessment.running?.id ?? null)
}

/** A shared chat and one closed by an assessment can only be read. */
export const selectIsReadOnly = (state: RootState) =>
  state.conversation.activeConversation?.isOwner === false ||
  selectActiveChatClosedByAssessment(state)

export const selectAssessmentSettings =
  (groupId: number) => (state: RootState) =>
    state.assessment.settingsByGroupId[groupId] ?? null
export const selectAssessmentSettingsStatus = (state: RootState) =>
  state.assessment.settingsStatus
export const selectAssessmentParticipants = (state: RootState) =>
  state.assessment.participants
export const selectAssessmentParticipantsStatus = (state: RootState) =>
  state.assessment.participantsStatus
export const selectAssessmentTranscript = (state: RootState) =>
  state.assessment.transcript
export const selectAssessmentTranscriptStatus = (state: RootState) =>
  state.assessment.transcriptStatus

export default assessmentSlice.reducer
