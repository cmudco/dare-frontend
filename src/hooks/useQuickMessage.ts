import { sendMessage } from '@/redux/asyncThunks/conversation'
import { selectChatJoined } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectReplyInProgress } from '@/redux/messageQueueSlice'
import { toast } from '@/utils/toast'

/** Sends a message for a button in the chat, apart from the message box. */
export const useQuickMessage = () => {
  const dispatch = useAppDispatch()
  const isJoined = useAppSelector(selectChatJoined)
  const isReplyInProgress = useAppSelector(selectReplyInProgress)

  // Images waiting in the message box belong to the user's own next message.
  const send = async (message: string, skill?: string) => {
    const result = await dispatch(sendMessage({ message, skill, images: [] }))
    if (sendMessage.rejected.match(result))
      toast.error("Couldn't send that. Try again in a moment.")
  }

  return { send, isReplyInProgress, canSend: isJoined && !isReplyInProgress }
}
