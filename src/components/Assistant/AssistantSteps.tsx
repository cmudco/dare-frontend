import { Check, CircleSlash, Loader2, X, type LucideIcon } from 'lucide-react'
import { describeToolStep } from '@/constants/assistant'
import { cn } from '@/lib/utils'
import type { ToolArguments } from '@/schemas/toolCalls'
import { AssistantStepStatus } from '@/utils/constants/assistant'

export interface AssistantStepView {
  key: string
  name: string
  status: AssistantStepStatus
  arguments: ToolArguments
}

const LOOKS: Record<
  AssistantStepStatus,
  { icon: LucideIcon; className?: string; hasRun: boolean; ending?: string }
> = {
  [AssistantStepStatus.RUNNING]: {
    icon: Loader2,
    className: 'animate-spin',
    hasRun: false,
    ending: '…',
  },
  [AssistantStepStatus.COMPLETED]: { icon: Check, hasRun: true },
  [AssistantStepStatus.FAILED]: {
    icon: X,
    className: 'text-destructive',
    hasRun: true,
  },
  [AssistantStepStatus.CANCELLED]: {
    icon: CircleSlash,
    hasRun: false,
    ending: ' · Not run',
  },
}

/** The tools an answer ran (or is running), one muted line each. */
export function AssistantSteps({ steps }: { steps: AssistantStepView[] }) {
  if (steps.length === 0) return null
  return (
    <ul className='mb-1.5 space-y-1' aria-label='Assistant steps'>
      {steps.map((step) => {
        const { icon: Icon, className, hasRun, ending } = LOOKS[step.status]
        return (
          <li
            key={step.key}
            className='flex items-start gap-1.5 text-xs text-muted-foreground'
          >
            <Icon className={cn('mt-0.5 h-3 w-3 shrink-0', className)} />
            <span className='min-w-0 break-words'>
              {describeToolStep(step.name, step.arguments, !hasRun)}
              {ending}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
