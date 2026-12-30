import { updateConversation } from '@/redux/asyncThunks/conversation'
import { updateManualTool } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { ProviderTool } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'

/** Turns a provider tool on or off for the open chat in Manual, where all start off. */
export const useSetManualTool = () => {
  const dispatch = useAppDispatch()
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )

  return async (tool: ProviderTool, on: boolean) => {
    if (!conversation) return
    const { conversationId, manualTools = [] } = conversation
    const others = manualTools.filter((item) => item !== tool)
    dispatch(updateManualTool({ conversationId, tool, on }))
    const result = await dispatch(
      updateConversation({
        conversationId,
        updates: { manualTools: on ? [...others, tool] : others },
      })
    )
    if (updateConversation.rejected.match(result)) {
      dispatch(updateManualTool({ conversationId, tool, on: !on }))
      toast.error("Couldn't change this chat's tools. Please try again.")
    }
  }
}
