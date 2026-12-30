import { cn } from '@/lib/utils'
import type { Message, MessageUsageDetail } from '@/redux/types/conversation'
import { ROLE_LABELS } from '@/utils/ensemble'
import { getToolPresentation } from '@/utils/toolActivityPresentation'
import { usageRounds } from '@/utils/usageDetails'

const FROM_CACHE = 'bg-primary/30'
const READ_ANEW = 'bg-primary'

/** What a step did: a council names the seat and its model, a reply its tools. */
const stepTitle = (message: Message, step: MessageUsageDetail) => {
  if (step.role) return `${ROLE_LABELS[step.role]} · ${step.model}`
  const calls = message.toolCalls?.filter(({ round }) => round === step.round)
  const titles = calls?.map(
    ({ toolName }) => getToolPresentation(toolName).title
  )
  return [...new Set(titles)].join(', ') || 'Answer'
}

/** How the input of a reply adds up: every step reads the conversation again. */
const UsageSteps = ({ message }: { message: Message }) => {
  const steps = usageRounds(message)
  if (steps.length < 2) return null
  const largest = Math.max(...steps.map(({ inputTokens }) => inputTokens))

  return (
    <div className='space-y-3 rounded-md bg-muted p-3'>
      <p className='text-sm font-medium text-muted-foreground'>
        Input Tokens, Step by Step
      </p>
      <ol className='space-y-2.5'>
        {steps.map((step) => {
          const cached = step.cachedInputTokens ?? 0
          const parts = [
            { color: FROM_CACHE, tokens: cached },
            { color: READ_ANEW, tokens: step.inputTokens - cached },
          ]
          return (
            <li key={step.round}>
              <div className='flex justify-between gap-3 text-xs'>
                <span className='truncate'>
                  {step.round}. {stepTitle(message, step)}
                </span>
                <span className='font-mono'>
                  {step.inputTokens.toLocaleString()}
                </span>
              </div>
              <div className='mt-1 flex h-1.5 overflow-hidden rounded-full bg-background'>
                {parts.map(({ color, tokens }) => (
                  <div
                    key={color}
                    className={color}
                    style={{ width: `${(tokens / largest) * 100}%` }}
                  />
                ))}
              </div>
            </li>
          )
        })}
      </ol>
      <div className='flex gap-4 text-xs text-muted-foreground'>
        {[
          { color: READ_ANEW, label: 'Read anew' },
          { color: FROM_CACHE, label: 'From the cache, at a lower price' },
        ].map(({ color, label }) => (
          <span key={label} className='flex items-center gap-1.5'>
            <span className={cn('h-2 w-2 rounded-full', color)} />
            {label}
          </span>
        ))}
      </div>
      <p className='text-xs text-muted-foreground'>
        Every step sends the whole conversation again, files included. The input
        total above adds up all steps.
      </p>
    </div>
  )
}

export default UsageSteps
