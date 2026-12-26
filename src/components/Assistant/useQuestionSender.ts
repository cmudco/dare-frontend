import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  assistantQuestionDropped,
  selectAssistant,
  selectAssistantLimitReached,
} from '@/redux/assistantSlice'
import { answerSuggestion } from '@/redux/asyncThunks/suggestion'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { assistantSocketSend } from '@/redux/middleware/assistantSocketMiddleware'
import { SuggestionAnswer } from '@/utils/constants/suggestion'

/** Sends a waiting question once its chat, the connection and the model are free. */
export const useQuestionSender = () => {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const { pendingQuestion, threadId, connection, answeringThreadId } =
    useAppSelector(selectAssistant)
  const limitReached = useAppSelector(selectAssistantLimitReached)
  const isFree = connection === 'connected' && answeringThreadId === null

  useEffect(() => {
    if (!pendingQuestion || threadId === null || !isFree) return
    // The input says why; sending it tomorrow would come out of nowhere.
    if (limitReached) {
      dispatch(assistantQuestionDropped())
      return
    }
    const { text, suggestion } = pendingQuestion
    dispatch(assistantSocketSend({ threadId, message: text, path: pathname }))
    if (suggestion)
      dispatch(
        answerSuggestion({ suggestion, answer: SuggestionAnswer.ACCEPTED })
      )
  }, [pendingQuestion, threadId, isFree, limitReached, pathname, dispatch])
}
