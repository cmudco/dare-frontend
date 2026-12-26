export type Emotion = 'love' | 'happy' | 'neutral' | 'confused' | 'sad'
export type FeedbackCategory =
  | 'bug'
  | 'idea'
  | 'ui'
  | 'performance'
  | 'docs'
  | 'other'
export type FeedbackStep = 'emotion' | 'category' | 'details' | 'thankyou'

export interface FeedbackData {
  emotion: Emotion | null
  category: FeedbackCategory | null
  message: string
  screenshot: string | null
}

export interface FeedbackContext {
  page: string
  conversationId?: string
  userId?: string
  timestamp: string
  browserInfo: string
}

export interface FeedbackPayload extends FeedbackData {
  context: FeedbackContext
}

/** What the Ask DARE sidebar shows; it opens on the news. */
export enum HelpTab {
  NEWS = 'news',
  ASSISTANT = 'assistant',
  FEEDBACK = 'feedback',
}

export interface FeedbackState {
  isOpen: boolean
  tab: HelpTab
  currentStep: FeedbackStep
  direction: number // 1 for forward, -1 for backward
  data: FeedbackData
  isSubmitting: boolean
  isCapturingScreenshot: boolean
}
