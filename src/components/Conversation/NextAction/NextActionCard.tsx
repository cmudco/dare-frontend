import { dismissNextAction } from '@/redux/asyncThunks/conversation'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { NextAction } from '@/redux/types/conversation'
import { NextActionKind } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import { NextStepCard } from './NextStepCard'
import { TurnOnToolCard } from './TurnOnToolCard'

interface NextActionCardProps {
  messageId: string
  action: NextAction
  onChangeStep: (step: string) => void
}

/** The one-click way on from the latest reply. */
export const NextActionCard = ({
  messageId,
  action,
  onChangeStep,
}: NextActionCardProps) => {
  const dispatch = useAppDispatch()
  const awaitingReply = useAppSelector(
    (state) =>
      state.messageQueue.awaitingReplyConversationId !== null &&
      state.messageQueue.awaitingReplyConversationId ===
        state.conversation.activeConversation?.conversationId
  )

  const dismiss = async () => {
    const result = await dispatch(dismissNextAction(messageId))
    if (dismissNextAction.rejected.match(result))
      toast.error("Couldn't close this. Please try again.")
  }

  return action.kind === NextActionKind.TURN_ON ? (
    <TurnOnToolCard
      messageId={messageId}
      tool={action.tool}
      disabled={awaitingReply}
      onDismiss={dismiss}
    />
  ) : (
    <NextStepCard
      action={action}
      disabled={awaitingReply}
      onChangeStep={onChangeStep}
      onDismiss={dismiss}
    />
  )
}
