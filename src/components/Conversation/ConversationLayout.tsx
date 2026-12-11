import React, { useEffect } from 'react'
import ConversationHistory from './ConversationHistory'
import ActiveConversation from './ActiveConversation'
import ConversationTourOverlay from '@/components/ConversationTour'
import { useConversationTourAutoTrigger } from '@/components/ConversationTour/useConversationTour'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { getTags } from '@/redux/asyncThunks/tag'
import { getFiles, getFolders } from '@/redux/asyncThunks/file'
import {
  fetchConversationSummaries,
  getConversations,
} from '@/redux/asyncThunks/conversation'
import { getPrompts } from '@/redux/asyncThunks/prompt'
import { getAgents } from '@/redux/asyncThunks/agent'
import AssessmentRulesPanel from '@/components/Assessment/AssessmentRulesPanel'
import {
  selectAssessmentRulesOpen,
  selectRunningAssessment,
} from '@/redux/assessmentSlice'

const ConversationLayout: React.FC = () => {
  const dispatch = useAppDispatch()
  useConversationTourAutoTrigger()

  const runningAssessmentId =
    useAppSelector(selectRunningAssessment)?.id ?? null
  const locked = runningAssessmentId !== null
  const rulesOpen = useAppSelector(selectAssessmentRulesOpen)

  // The server lists only an assessment's chats while it runs, so the list
  // reloads whenever one starts or ends.
  useEffect(() => {
    dispatch(getConversations())
  }, [dispatch, runningAssessmentId])

  // Loaded once per visit; switching chats reads these from the store. An
  // assessment locks all of them.
  useEffect(() => {
    if (locked) return
    dispatch(getFiles())
    dispatch(getFolders())
    dispatch(getTags())
    dispatch(fetchConversationSummaries())
    dispatch(getPrompts())
    dispatch(getAgents())
  }, [dispatch, locked])

  return (
    <div className='flex h-full min-h-0 overflow-hidden'>
      <ActiveConversation />
      {locked && rulesOpen ? <AssessmentRulesPanel /> : <ConversationHistory />}
      <ConversationTourOverlay />
    </div>
  )
}

export default ConversationLayout
