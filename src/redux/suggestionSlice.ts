import {
  createSelector,
  createSlice,
  isAnyOf,
  type UnknownAction,
} from '@reduxjs/toolkit'
import { isFinalAiMessage, type SocketMessage } from '@/utils/socketMessage'
import type { MutedSuggestion, Suggestion } from '@/schemas/suggestion'
import { ProactiveHelp, SuggestionLevel } from '@/utils/constants/suggestion'
import { runProposalCommand } from './asyncThunks/assistant'
import {
  answerSuggestion,
  fetchMutedSuggestions,
  fetchSuggestions,
  prepareSuggestion,
  unmuteSuggestion,
} from './asyncThunks/suggestion'
import { updateConversation } from './asyncThunks/conversation'
import { updateUserProfile, userLogout } from './asyncThunks/user'
import type { RootState } from './store'

interface SuggestionState {
  /** What to raise on the open page, the important ones first. */
  items: Suggestion[]
  /** The latest request; an answer or a new page makes its response stale. */
  requestId: string | null
  /** Rises when something happened that can change the suggestions. */
  revision: number
  /** Shown to the user already, so neither the card nor the dot returns. */
  seen: string[]
  /** The suggestion open as a card. */
  card: string | null
  /** Cards that opened once; ignored ones stay behind the dot. */
  opened: string[]
  preparing: string | null
  muted: MutedSuggestion[]
}

const initialState: SuggestionState = {
  items: [],
  requestId: null,
  revision: 0,
  seen: [],
  card: null,
  opened: [],
  preparing: null,
  muted: [],
}

export const suggestionKey = ({ kind, subject }: Suggestion) =>
  `${kind}:${subject}`

/** Answered: gone now, and not brought back by a response on its way. */
const drop = (state: SuggestionState, suggestion: Suggestion) => {
  const key = suggestionKey(suggestion)
  state.items = state.items.filter((item) => suggestionKey(item) !== key)
  if (state.card === key) state.card = null
  state.requestId = null
}

/** Opens a card for the first important suggestion that never had one. */
const openCard = (state: SuggestionState) => {
  const keys = state.items
    .filter(({ level }) => level === SuggestionLevel.IMPORTANT)
    .map(suggestionKey)
  if (state.card && keys.includes(state.card)) return
  state.card =
    keys.find(
      (key) => !state.seen.includes(key) && !state.opened.includes(key)
    ) ?? null
  if (state.card) state.opened.push(state.card)
}

/** A chat turn ended, well or badly. */
const isTurnEnd = (action: UnknownAction): action is UnknownAction =>
  action.type === 'socket/error' ||
  (action.type === 'socket/message' &&
    isFinalAiMessage(action.payload as SocketMessage))

const suggestionSlice = createSlice({
  name: 'suggestion',
  initialState,
  reducers: {
    suggestionsSeen(state) {
      state.seen = [
        ...new Set([...state.seen, ...state.items.map(suggestionKey)]),
      ]
      state.card = null
    },
    suggestionCardClosed(state) {
      state.card = null
    },
    /** Another page's suggestions must not outlive the visit. */
    suggestionsPageEntered(state) {
      state.items = []
      state.card = null
      state.requestId = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSuggestions.pending, (state, action) => {
        state.requestId = action.meta.requestId
      })
      .addCase(fetchSuggestions.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.items = action.payload
        openCard(state)
      })
      .addCase(answerSuggestion.pending, (state, action) => {
        drop(state, action.meta.arg.suggestion)
      })
      .addCase(prepareSuggestion.pending, (state, action) => {
        state.preparing = suggestionKey(action.meta.arg.suggestion)
      })
      .addCase(prepareSuggestion.fulfilled, (state, action) => {
        drop(state, action.meta.arg.suggestion)
      })
      .addCase(fetchMutedSuggestions.fulfilled, (state, action) => {
        state.muted = action.payload
      })
      .addCase(unmuteSuggestion.fulfilled, (state, action) => {
        state.muted = state.muted.filter(({ kind }) => kind !== action.meta.arg)
      })
      .addCase(userLogout.pending, () => initialState)
      .addMatcher(
        isAnyOf(prepareSuggestion.fulfilled, prepareSuggestion.rejected),
        (state) => {
          state.preparing = null
        }
      )
      .addMatcher(
        isAnyOf(
          isTurnEnd,
          answerSuggestion.fulfilled,
          answerSuggestion.rejected,
          prepareSuggestion.fulfilled,
          prepareSuggestion.rejected,
          runProposalCommand.fulfilled,
          unmuteSuggestion.fulfilled,
          updateConversation.fulfilled,
          updateUserProfile.fulfilled
        ),
        (state) => {
          state.revision += 1
        }
      )
  },
})

export const { suggestionsSeen, suggestionCardClosed, suggestionsPageEntered } =
  suggestionSlice.actions

const selectSuggestionState = (state: RootState) => state.suggestion

export const selectSuggestions = (state: RootState) => state.suggestion.items

export const selectProactiveHelp = (state: RootState) =>
  state.user.user?.proactiveHelp ?? ProactiveHelp.SUGGEST

/** Lights the dot: something on this page the user has not looked at. */
export const selectHasUnseenSuggestions = createSelector(
  selectSuggestionState,
  ({ items, seen }) => items.some((item) => !seen.includes(suggestionKey(item)))
)

/** The suggestion to show as a card, when the user wants cards. */
export const selectSuggestionCard = (state: RootState) =>
  selectProactiveHelp(state) === ProactiveHelp.SUGGEST
    ? (state.suggestion.items.find(
        (item) => suggestionKey(item) === state.suggestion.card
      ) ?? null)
    : null

export default suggestionSlice.reducer
