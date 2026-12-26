import { useEffect } from 'react'
import { selectAssistant } from '@/redux/assistantSlice'
import { fetchAssistantChats } from '@/redux/asyncThunks/assistant'
import { fetchProjects } from '@/redux/asyncThunks/project'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { ChannelKind } from '@/redux/types/channel'

/** Keeps the user's conversations and projects up to date while the sidebar is open. */
export const useChannels = () => {
  const dispatch = useAppDispatch()
  const { chats, channel, threadId, messages } = useAppSelector(selectAssistant)
  const projectsStatus = useAppSelector((state) => state.project.status)
  // A conversation is listed from its first question on.
  const isUnlisted =
    channel.kind !== ChannelKind.TODAY &&
    messages.length > 0 &&
    !chats.some(({ id }) => id === threadId)

  useEffect(() => {
    void dispatch(fetchAssistantChats())
  }, [dispatch])

  useEffect(() => {
    if (isUnlisted) void dispatch(fetchAssistantChats())
  }, [isUnlisted, dispatch])

  useEffect(() => {
    if (projectsStatus === 'idle') void dispatch(fetchProjects())
  }, [projectsStatus, dispatch])
}
