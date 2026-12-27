import { sendMessage } from '@/redux/asyncThunks/conversation'
import { selectIsReadOnly } from '@/redux/assessmentSlice'
import { selectChatJoined, selectModelCanMake } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectReplyInProgress } from '@/redux/messageQueueSlice'
import { toast } from '@/utils/toast'

/** Sends a message for a button in the chat, apart from the message box. */
export const useQuickMessage = () => {
  const dispatch = useAppDispatch()
  const isJoined = useAppSelector(selectChatJoined)
  const isReplyInProgress = useAppSelector(selectReplyInProgress)
  const isReadOnly = useAppSelector(selectIsReadOnly)
  const modelCanMake = useAppSelector(selectModelCanMake)

  // Images waiting in the message box belong to the user's own next message.
  const send = async (message: string, skill?: string) => {
    const result = await dispatch(sendMessage({ message, skill, images: [] }))
    if (sendMessage.rejected.match(result))
      toast.error("Couldn't send that. Try again in a moment.")
  }

  const canSend = isJoined && !isReadOnly && !isReplyInProgress
  return { send, isReplyInProgress, canSend, canMake: canSend && modelCanMake }
}
