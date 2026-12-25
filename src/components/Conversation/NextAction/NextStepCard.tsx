import { Button } from '@/components/ui/button'
import { sendMessage } from '@/redux/asyncThunks/conversation'
import { useAppDispatch } from '@/redux/hooks'
import type { StepAction } from '@/redux/types/conversation'
import { NextActionKind } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import { NextActionFrame } from './NextActionFrame'

interface NextStepCardProps {
  action: StepAction
  disabled: boolean
  /** Puts the step in the message box to be rewritten. */
  onChangeStep: (step: string) => void
  onDismiss: () => void
}

/** The step the AI would take next, or what the tool limit left undone. */
export const NextStepCard = ({
  action: { kind, step },
  disabled,
  onChangeStep,
  onDismiss,
}: NextStepCardProps) => {
  const dispatch = useAppDispatch()
  const carryOn = kind === NextActionKind.CARRY_ON

  // Images waiting in the message box belong to the user's own next message.
  const runStep = async () => {
    const result = await dispatch(
      sendMessage({
        message: carryOn ? `Carry on: ${step}` : step,
        images: [],
      })
    )
    if (sendMessage.rejected.match(result))
      toast.error("Couldn't send that. Try again in a moment.")
  }

  return (
    <NextActionFrame
      label={
        carryOn
          ? 'Paused: this reply used all its tool steps. Still to do'
          : 'Next step'
      }
      title={step}
    >
      <Button size='sm' className='h-8' disabled={disabled} onClick={runStep}>
        {carryOn ? 'Carry on' : 'Run this step'}
      </Button>
      <Button
        size='sm'
        variant='outline'
        className='h-8'
        disabled={disabled}
        onClick={() => onChangeStep(step)}
      >
        Change it
      </Button>
      <Button
        size='sm'
        variant='ghost'
        className='h-8'
        disabled={disabled}
        onClick={onDismiss}
      >
        Finish here
      </Button>
    </NextActionFrame>
  )
}
