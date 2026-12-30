import { Loader2 } from 'lucide-react'
import type { AssistantLiveStep } from '@/redux/assistantSlice'
import type { AssistantMessage } from '@/schemas/assistantSocket'
import {
  AssistantMessageStatus,
  AssistantRole,
  AssistantStepStatus,
  OFFER_NEXT_STEPS_TOOL,
} from '@/utils/constants/assistant'
import { AnswerEnd } from './AnswerEnd'
import { AssistantMarkdown } from './AssistantMarkdown'
import { AssistantSteps, type AssistantStepView } from './AssistantSteps'
import { QuestionBubble } from './QuestionBubble'

export function AssistantMessageBubble({
  message,
  liveSteps,
}: {
  message: AssistantMessage
  liveSteps: AssistantLiveStep[]
}) {
  if (message.role === AssistantRole.USER) {
    return <QuestionBubble text={message.content} quote={message.news?.title} />
  }
  const isStreaming = message.status === AssistantMessageStatus.STREAMING
  const steps: AssistantStepView[] = isStreaming
    ? liveSteps.map((step) => ({ ...step, key: step.id }))
    : message.toolCalls.map((call, index) => ({
        key: `${message.id}-${index}`,
        name: call.name,
        status: call.status,
        arguments: call.arguments,
      }))
  // What it offers shows as buttons below, not as something it looked up.
  const shownSteps = steps.filter(({ name }) => name !== OFFER_NEXT_STEPS_TOOL)
  const isRunningTool = shownSteps.some(
    (step) => step.status === AssistantStepStatus.RUNNING
  )
  return (
    <div className='text-sm text-foreground'>
      <AssistantSteps steps={shownSteps} />
      {message.content && (
        <div className='w-fit max-w-[92%] rounded-3xl rounded-bl-lg bg-muted px-4 py-2.5'>
          <AssistantMarkdown content={message.content} />
        </div>
      )}
      {isStreaming && !isRunningTool && !message.content && (
        <div className='flex items-center gap-2 text-xs text-muted-foreground'>
          <Loader2 className='h-3 w-3 animate-spin' />
          {steps.length ? 'Reading what I found…' : 'Thinking…'}
        </div>
      )}
      <AnswerEnd message={message} />
    </div>
  )
}
