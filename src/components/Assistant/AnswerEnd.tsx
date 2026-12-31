import { Map as MapIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { assistantTourRequested, tourRequestOf } from '@/redux/assistantSlice'
import { useAppDispatch } from '@/redux/hooks'
import type { AssistantMessage } from '@/schemas/assistantSocket'
import { AssistantMessageStatus } from '@/utils/constants/assistant'
import { ActionCard } from './ActionCard'
import { ProposalCard } from './ProposalCard'

interface AnswerEndProps {
  message: AssistantMessage
  isOnCard?: boolean
}

/** What comes with an answer: a tour, changes to apply, or how it was cut short. */
export const AnswerEnd = ({ message, isOnCard }: AnswerEndProps) => {
  const dispatch = useAppDispatch()
  const { status, proposals } = message
  const tour =
    status === AssistantMessageStatus.STREAMING ? null : tourRequestOf(message)
  return (
    <>
      {tour && (
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='mt-2 h-8 gap-1.5 rounded-full text-xs'
          onClick={() => dispatch(assistantTourRequested(tour))}
        >
          <MapIcon className='h-3.5 w-3.5' />
          Start tour
        </Button>
      )}
      {proposals.map((proposal) => {
        const [action] = proposal.actions
        return action.run ? (
          <ActionCard
            key={proposal.id}
            proposal={proposal}
            action={action}
            run={action.run}
            isFlat={isOnCard}
          />
        ) : (
          <ProposalCard
            key={proposal.id}
            proposal={proposal}
            isFlat={isOnCard}
          />
        )
      })}
      {status === AssistantMessageStatus.FAILED && (
        <p className='mt-1 text-xs text-destructive'>
          Something went wrong answering this. Please try again.
        </p>
      )}
      {status === AssistantMessageStatus.STOPPED && (
        <p className='mt-1 text-xs text-muted-foreground'>Stopped</p>
      )}
    </>
  )
}
