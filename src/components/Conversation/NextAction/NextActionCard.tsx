import { Button } from '@/components/ui/button'
import {
  dismissNextAction,
  sendMessage,
} from '@/redux/asyncThunks/conversation'
import { selectChatJoined } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { NextAction } from '@/redux/types/conversation'
import { NextActionKind } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'

interface NextActionCardProps {
  messageId: string
  action: NextAction
  /** Puts the step in the message box to be rewritten. */
  onChangeStep: (step: string) => void
}

/** The step the AI would take next, or what the tool limit left undone. */
export const NextActionCard = ({
  messageId,
  action: { kind, step },
  onChangeStep,
}: NextActionCardProps) => {
  const dispatch = useAppDispatch()
  const awaitingReply = useAppSelector(
    (state) =>
      state.messageQueue.awaitingReplyConversationId !== null &&
      state.messageQueue.awaitingReplyConversationId ===
        state.conversation.activeConversation?.conversationId
  )
  const joined = useAppSelector(selectChatJoined)
  const carryOn = kind === NextActionKind.CARRY_ON
  const label = carryOn
    ? 'Paused: this reply used all its tool steps. Still to do'
    : 'Next step'

  // Images waiting in the message box belong to the user's own next message.
  const runStep = async () => {
    const result = await dispatch(
      sendMessage({ message: carryOn ? `Carry on: ${step}` : step, images: [] })
    )
    if (sendMessage.rejected.match(result))
      toast.error("Couldn't send that. Try again in a moment.")
  }

  const dismiss = async () => {
    const result = await dispatch(dismissNextAction(messageId))
    if (dismissNextAction.rejected.match(result))
      toast.error("Couldn't close this. Please try again.")
  }

  return (
    <section
      aria-label={label}
      className='animate-in rounded-lg border border-primary/40 bg-card p-3 duration-200 fade-in slide-in-from-top-1 motion-reduce:animate-none'
    >
      <p className='text-xs text-muted-foreground'>{label}</p>
      <p className='text-sm font-medium break-words text-foreground'>{step}</p>
      <div className='mt-3 flex flex-wrap items-center gap-2'>
        <Button
          size='sm'
          className='h-8'
          disabled={awaitingReply || !joined}
          onClick={runStep}
        >
          {carryOn ? 'Carry on' : 'Run this step'}
        </Button>
        <Button
          size='sm'
          variant='outline'
          className='h-8'
          disabled={awaitingReply}
          onClick={() => onChangeStep(step)}
        >
          Change it
        </Button>
        <Button
          size='sm'
          variant='ghost'
          className='h-8'
          disabled={awaitingReply}
          onClick={dismiss}
        >
          Finish here
        </Button>
      </div>
    </section>
  )
}
