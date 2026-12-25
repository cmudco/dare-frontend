import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  answerSuggestionAPI,
  getMutedSuggestionsAPI,
  getSuggestionsAPI,
  prepareSuggestionAPI,
  unmuteSuggestionAPI,
} from '@/api/suggestion'
import type { AssistantMessage } from '@/schemas/assistantSocket'
import type { MutedSuggestion, Suggestion } from '@/schemas/suggestion'
import type { SuggestionAnswer } from '@/utils/constants/suggestion'
import {
  hasAppliedChanges,
  refreshChangedViews,
  type ChangedViewsState,
} from './assistant'

export const fetchSuggestions = createAsyncThunk<Suggestion[], string>(
  'suggestion/fetch',
  (path) => getSuggestionsAPI(path)
)

export const answerSuggestion = createAsyncThunk<
  void,
  { suggestion: Suggestion; answer: SuggestionAnswer }
>('suggestion/answer', ({ suggestion, answer }) =>
  answerSuggestionAPI(suggestion, answer)
)

/** Has the server write the suggested change into the Ask DARE thread. */
export const prepareSuggestion = createAsyncThunk<
  AssistantMessage,
  { suggestion: Suggestion; path: string },
  { state: ChangedViewsState }
>('suggestion/prepare', async ({ suggestion, path }, { dispatch }) => {
  const message = await prepareSuggestionAPI(suggestion, path)
  if (hasAppliedChanges(message)) dispatch(refreshChangedViews())
  return message
})

export const fetchMutedSuggestions = createAsyncThunk<MutedSuggestion[]>(
  'suggestion/fetchMuted',
  () => getMutedSuggestionsAPI()
)

export const unmuteSuggestion = createAsyncThunk<void, string>(
  'suggestion/unmute',
  (kind) => unmuteSuggestionAPI(kind)
)
