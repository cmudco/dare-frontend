import { Button } from '@/components/ui/button'
import { FEEDBACK_MESSAGE_MAX_LENGTH } from '@/constants/feedback'
import { useAppDispatch } from '@/redux/hooks'
import { reportDrafted } from '@/redux/feedbackSlice'
import type { AssistantMessage } from '@/schemas/assistantSocket'

interface ReportAnswerProps {
  /** The news the chat is about. */
  topic?: string
  question: AssistantMessage
  answer: AssistantMessage
}

/** The way on when the answer did not help: what is known goes to the team. */
export const ReportAnswer = ({
  topic,
  question,
  answer,
}: ReportAnswerProps) => {
  const dispatch = useAppDispatch()
  const draft = [
    topic,
    question.content,
    `Ask DARE answered:\n${answer.content}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, FEEDBACK_MESSAGE_MAX_LENGTH)
  return (
    <p className='flex items-center gap-1 text-xs text-muted-foreground'>
      Didn't help?
      <Button
        type='button'
        variant='link'
        size='sm'
        className='h-auto p-0 text-xs'
        onClick={() => dispatch(reportDrafted(draft))}
      >
        Report it
      </Button>
    </p>
  )
}
