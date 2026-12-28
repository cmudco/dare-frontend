import { MessageCircleQuestion } from 'lucide-react'
import { nextStepsOf, offerDeclined } from '@/redux/assistantSlice'
import { askInChannel } from '@/redux/asyncThunks/askDare'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { AssistantMessage } from '@/schemas/assistantSocket'
import { CardDeck } from './CardDeck'
import { cardIconClass } from './CardFace'

interface NextStepsProps {
  question: AssistantMessage
  answer: AssistantMessage
}

/** What Ask DARE offers to do next. A yes asks for exactly what the card says, about
 * the page the answer was about. */
export const NextSteps = ({ question, answer }: NextStepsProps) => {
  const dispatch = useAppDispatch()
  const declined = useAppSelector((state) => state.assistant.declinedOffers)
  const open = nextStepsOf(answer).filter(
    ({ request }) => !declined.includes(`${answer.id}:${request}`)
  )
  if (open.length === 0) return null
  return (
    <CardDeck
      testId='next-steps'
      cards={open.map(({ request, outcome }) => ({
        id: request,
        icon: <MessageCircleQuestion className={cardIconClass} aria-hidden />,
        title: request,
        text: outcome,
        asideLabel: 'Not now',
        onSetAside: () => dispatch(offerDeclined(`${answer.id}:${request}`)),
        step: {
          label: 'Yes',
          onTake: () =>
            dispatch(askInChannel({ text: request, path: question.pagePath })),
        },
      }))}
    />
  )
}
