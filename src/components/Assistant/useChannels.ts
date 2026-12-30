import { useEffect } from 'react'
import { selectAssistant } from '@/redux/assistantSlice'
import {
  fetchAssistantChats,
  reloadThread,
} from '@/redux/asyncThunks/assistant'
import { fetchProjects } from '@/redux/asyncThunks/project'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { ChannelKind } from '@/redux/types/channel'
import { AssistantMessageStatus } from '@/utils/constants/assistant'

const LOOK_AGAIN_MS = 3_000

/** Keeps the user's conversations and projects up to date while the sidebar is open. */
export const useChannels = () => {
  const dispatch = useAppDispatch()
  const {
    chats,
    channel,
    threadId,
    messages,
    answeringThreadId,
    latestAnswer,
  } = useAppSelector(selectAssistant)
  const projectsStatus = useAppSelector((state) => state.project.status)
  // A conversation is listed from its first question on.
  const isUnlisted =
    channel.kind !== ChannelKind.TODAY &&
    messages.length > 0 &&
    !chats.some(({ id }) => id === threadId)

  // Another tab asked: only that one is told how the answer goes.
  const isAnsweredElsewhere =
    threadId !== answeringThreadId &&
    messages.some(({ status }) => status === AssistantMessageStatus.STREAMING)

  // Again after each answer, which may be in a chat that is not open.
  useEffect(() => {
    void dispatch(fetchAssistantChats())
  }, [latestAnswer?.id, dispatch])

  useEffect(() => {
    if (threadId === null || !isAnsweredElsewhere) return
    const timer = setInterval(
      () => void dispatch(reloadThread(threadId)),
      LOOK_AGAIN_MS
    )
    return () => clearInterval(timer)
  }, [threadId, isAnsweredElsewhere, dispatch])

  useEffect(() => {
    if (isUnlisted) void dispatch(fetchAssistantChats())
  }, [isUnlisted, dispatch])

  useEffect(() => {
    if (projectsStatus === 'idle') void dispatch(fetchProjects())
  }, [projectsStatus, dispatch])
}
