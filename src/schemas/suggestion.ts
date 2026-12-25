import { z } from 'zod'
import {
  SuggestionActionType,
  SuggestionLevel,
} from '@/utils/constants/suggestion'

/** Something Ask DARE noticed on the user's current page. */
export const SuggestionSchema = z.object({
  kind: z.string(),
  /** The exact occurrence, so answering one failure leaves the next. */
  subject: z.string(),
  level: z.enum(SuggestionLevel),
  title: z.string(),
  detail: z.string(),
  action: z.object({
    type: z.enum(SuggestionActionType),
    label: z.string(),
    /** The question to ask, the path to open or the tour to start. */
    target: z.string(),
  }),
})

/** A kind of suggestion the user turned off. */
export const MutedSuggestionSchema = z.object({
  kind: z.string(),
  label: z.string(),
})

export type Suggestion = z.infer<typeof SuggestionSchema>
export type MutedSuggestion = z.infer<typeof MutedSuggestionSchema>
