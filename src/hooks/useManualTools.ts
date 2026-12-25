import { updateConversation } from '@/redux/asyncThunks/conversation'
import { updateManualTools } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { ProviderTool } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'

/** The provider tools the open chat may use in Manual mode, where all start off. */
export const useManualTools = () => {
  const dispatch = useAppDispatch()
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const manualTools = conversation?.manualTools ?? []

  /** Resolves to whether the server saved it. */
  const setManualTool = async (tool: ProviderTool, on: boolean) => {
    if (!conversation) return false
    const others = manualTools.filter((item) => item !== tool)
    const next = on ? [...others, tool] : others
    dispatch(updateManualTools(next))
    const result = await dispatch(
      updateConversation({
        conversationId: conversation.conversationId,
        updates: { manualTools: next },
      })
    )
    if (!updateConversation.rejected.match(result)) return true
    dispatch(updateManualTools(manualTools))
    toast.error("Couldn't change this chat's tools. Please try again.")
    return false
  }

  return { manualTools, setManualTool }
}
