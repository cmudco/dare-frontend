/** What an instructor can allow on top of plain chat. */
export enum AssessmentFeature {
  WEB_SEARCH = 'web_search',
  ARTIFACTS = 'artifacts',
  IMAGE_GENERATION = 'image_generation',
}

/** An assessment as its student sees it. */
export interface StudentAssessment {
  id: number
  title: string
  startsAt: string
  endsAt: string
  studentNote: string
  allowedFeatures: AssessmentFeature[]
  instructor: string
}

export interface MyAssessmentsResponse {
  serverTime: string
  running: StudentAssessment | null
  upcoming: StudentAssessment[]
}

/** What an instructor sets for a group's assessment. */
export interface AssessmentSettings {
  isActive: boolean
  title: string
  startsAt: string
  endsAt: string
  masterPrompt: string
  studentNote: string
  allowedFeatures: AssessmentFeature[]
}

export interface OwnedAssessmentGroup {
  id: number
  accessCode: string
  notes: string
  assessment: AssessmentSettings | null
}

export interface AssessmentParticipant {
  id: number
  email: string
  name: string
  conversationCount: number
  messageCount: number
  lastMessageAt: string | null
}

export enum TranscriptRole {
  STUDENT = 'student',
  ASSISTANT = 'assistant',
}

/** One message of an assessment's record, as the export writes it. */
export interface TranscriptRow {
  studentEmail: string
  conversationId: string
  conversationTitle: string
  sentAt: string
  role: TranscriptRole
  model: string
  text: string
  /** The first wording of a message that was later edited or regenerated. */
  originalText: string
  isEdited: boolean
  isRegenerated: boolean
  isDeleted: boolean
}
