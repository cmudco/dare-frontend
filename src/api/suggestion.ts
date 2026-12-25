import { z } from 'zod'
import {
  AssistantMessageSchema,
  type AssistantMessage,
} from '@/schemas/assistantSocket'
import {
  MutedSuggestionSchema,
  SuggestionSchema,
  type MutedSuggestion,
  type Suggestion,
} from '@/schemas/suggestion'
import { METHOD } from '@/utils/constants/requests'
import type { SuggestionAnswer } from '@/utils/constants/suggestion'
import { baseRequest } from '@/utils/requests'

export const getSuggestionsAPI = async (path: string): Promise<Suggestion[]> =>
  z.array(SuggestionSchema).parse(
    await baseRequest<unknown>({
      url: `api/assistant/suggestions/?path=${encodeURIComponent(path)}`,
      method: METHOD.GET,
    })
  )

export const answerSuggestionAPI = async (
  { kind, subject }: Suggestion,
  answer: SuggestionAnswer
): Promise<void> => {
  await baseRequest<unknown>({
    url: 'api/assistant/suggestions/answer/',
    method: METHOD.POST,
    data: { kind, subject, answer },
  })
}

export const prepareSuggestionAPI = async (
  { kind, subject }: Suggestion,
  path: string
): Promise<AssistantMessage> =>
  AssistantMessageSchema.parse(
    await baseRequest<unknown>({
      url: 'api/assistant/suggestions/prepare/',
      method: METHOD.POST,
      data: { kind, subject, path },
    })
  )

export const getMutedSuggestionsAPI = async (): Promise<MutedSuggestion[]> =>
  z.array(MutedSuggestionSchema).parse(
    await baseRequest<unknown>({
      url: 'api/assistant/suggestions/muted/',
      method: METHOD.GET,
    })
  )

export const unmuteSuggestionAPI = async (kind: string): Promise<void> => {
  await baseRequest<unknown>({
    url: `api/assistant/suggestions/muted/${kind}/`,
    method: METHOD.DELETE,
  })
}
