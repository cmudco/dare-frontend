import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { captureScreenshot, submitFeedback } from './asyncThunks/feedback'
import { userLogout } from './asyncThunks/user'
import {
  Emotion,
  FeedbackCategory,
  FeedbackStep,
  FeedbackState,
  HubTab,
} from './types/feedback'

const initialState: FeedbackState = {
  isOpen: false,
  tab: HubTab.CHAT,
  currentStep: 'emotion',
  direction: 1,
  data: {
    emotion: null,
    category: null,
    message: '',
    screenshot: null,
  },
  isSubmitting: false,
  isCapturingScreenshot: false,
}

const STEP_ORDER: FeedbackStep[] = [
  'emotion',
  'category',
  'details',
  'thankyou',
]

/** Opens the sidebar on a view; a form that was sent or closed starts afresh. */
const show = (state: FeedbackState, tab: HubTab): FeedbackState =>
  state.isOpen && state.currentStep !== 'thankyou'
    ? { ...state, tab }
    : { ...initialState, isOpen: true, tab }

const feedbackSlice = createSlice({
  name: 'feedback',
  initialState,
  reducers: {
    // What it showed stays while it slides out.
    hubClosed: (state) => {
      state.isOpen = false
    },
    hubOpened: (state, action: PayloadAction<HubTab>) =>
      show(state, action.payload),
    /** A problem Ask DARE could not solve, written up for the team to check. */
    reportDrafted: (state, action: PayloadAction<string>) => {
      state.tab = HubTab.FEEDBACK
      state.currentStep = 'details'
      state.data = {
        emotion: 'confused',
        category: 'bug',
        message: action.payload,
        screenshot: null,
      }
    },
    prevStep: (state) => {
      const currentIndex = STEP_ORDER.indexOf(state.currentStep)
      if (currentIndex > 0) {
        state.direction = -1
        state.currentStep = STEP_ORDER[currentIndex - 1]
      }
    },
    setEmotion: (state, action: PayloadAction<Emotion>) => {
      state.data.emotion = action.payload

      // Auto-advance to category step
      state.direction = 1
      state.currentStep = 'category'
    },
    setCategory: (state, action: PayloadAction<FeedbackCategory>) => {
      state.data.category = action.payload

      // Auto-advance to details step
      state.direction = 1
      state.currentStep = 'details'
    },
    setMessage: (state, action: PayloadAction<string>) => {
      state.data.message = action.payload
    },
    removeScreenshot: (state) => {
      state.data.screenshot = null
    },
    skipCategory: (state) => {
      state.direction = 1
      state.currentStep = 'details'
    },
  },
  extraReducers: (builder) => {
    builder
      // Screenshot capture
      .addCase(captureScreenshot.pending, (state) => {
        state.isCapturingScreenshot = true
      })
      .addCase(captureScreenshot.fulfilled, (state, action) => {
        state.isCapturingScreenshot = false
        state.data.screenshot = action.payload
      })
      .addCase(captureScreenshot.rejected, (state) => {
        state.isCapturingScreenshot = false
      })
      // Submit feedback
      .addCase(submitFeedback.pending, (state) => {
        state.isSubmitting = true
      })
      .addCase(submitFeedback.fulfilled, (state) => {
        state.isSubmitting = false
        state.direction = 1
        state.currentStep = 'thankyou'
      })
      .addCase(submitFeedback.rejected, (state) => {
        state.isSubmitting = false
      })
      .addCase(userLogout.pending, () => initialState)
  },
})

export const {
  hubClosed,
  hubOpened,
  reportDrafted,
  prevStep,
  setEmotion,
  setCategory,
  setMessage,
  removeScreenshot,
  skipCategory,
} = feedbackSlice.actions

// Re-export async thunks for convenience
export { captureScreenshot, submitFeedback }

export default feedbackSlice.reducer
