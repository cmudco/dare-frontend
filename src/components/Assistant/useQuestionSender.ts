import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  assistantQuestionsDropped,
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
  const { waitingQuestions, connection, answeringThreadId } =
    useAppSelector(selectAssistant)
  const limitReached = useAppSelector(selectAssistantLimitReached)
  const isFree = connection === 'connected' && answeringThreadId === null
  const next = waitingQuestions.find(({ isSent }) => !isSent)

  useEffect(() => {
    if (!next || next.threadId === null || !isFree) return
    // The input says why; sending it tomorrow would come out of nowhere.
    if (limitReached) {
      dispatch(assistantQuestionsDropped())
      return
    }
    const { threadId, text, suggestion, newsId, path } = next
    dispatch(
      assistantSocketSend({
        threadId,
        message: text,
        path: path ?? pathname,
        notificationId: newsId,
      })
    )
    if (suggestion)
      dispatch(
        answerSuggestion({ suggestion, answer: SuggestionAnswer.ACCEPTED })
      )
  }, [next, isFree, limitReached, pathname, dispatch])
}
