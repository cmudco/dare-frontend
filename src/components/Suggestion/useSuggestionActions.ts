import { useLocation, useNavigate } from 'react-router-dom'
import { assistantTourRequested } from '@/redux/assistantSlice'
import { askDare, showChat } from '@/redux/asyncThunks/askDare'
import { startAssistantThread } from '@/redux/asyncThunks/assistant'
import {
  answerSuggestion,
  prepareSuggestion,
} from '@/redux/asyncThunks/suggestion'
import { useAppDispatch } from '@/redux/hooks'
import { suggestionCardClosed } from '@/redux/suggestionSlice'
import type { Suggestion } from '@/schemas/suggestion'
import {
  SuggestionActionType,
  SuggestionAnswer,
} from '@/utils/constants/suggestion'
import { toast } from '@/utils/toast'

const FAILED = "That didn't work. Please try again."

/** What the user can do with a suggestion, wherever it is shown. */
export const useSuggestionActions = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const answer = async (suggestion: Suggestion, given: SuggestionAnswer) => {
    const result = await dispatch(
      answerSuggestion({ suggestion, answer: given })
    )
    const saved = answerSuggestion.fulfilled.match(result)
    if (!saved) toast.error(FAILED)
    return saved
  }

  const accept = async (suggestion: Suggestion) => {
    const { type, target } = suggestion.action
    switch (type) {
      case SuggestionActionType.ASK:
        dispatch(askDare({ text: target, suggestion }))
        break
      case SuggestionActionType.TOUR:
        dispatch(assistantTourRequested({ page: target }))
        void answer(suggestion, SuggestionAnswer.ACCEPTED)
        break
      case SuggestionActionType.OPEN:
        // Opening the page settles nothing, so it is not saved as an answer.
        dispatch(suggestionCardClosed())
        navigate(target)
        break
      case SuggestionActionType.PREPARE: {
        // The server writes the change into the open chat.
        await dispatch(startAssistantThread())
        const result = await dispatch(
          prepareSuggestion({ suggestion, path: pathname })
        )
        if (prepareSuggestion.fulfilled.match(result)) dispatch(showChat())
        else toast.error(FAILED)
        break
      }
    }
  }

  const mute = async (suggestion: Suggestion) => {
    if (await answer(suggestion, SuggestionAnswer.MUTED))
      toast.info('Turned off. You can turn it back on in Settings, under Chat.')
  }

  return {
    accept,
    dismiss: (suggestion: Suggestion) =>
      answer(suggestion, SuggestionAnswer.DISMISSED),
    mute,
  }
}
