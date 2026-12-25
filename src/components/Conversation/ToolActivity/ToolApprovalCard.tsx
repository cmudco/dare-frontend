import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MCPServerLogo } from '@/components/MCP/MCPServerLogo'
import { answerToolApproval } from '@/redux/asyncThunks/toolApproval'
import { useAppDispatch } from '@/redux/hooks'
import type { ToolCall } from '@/redux/types/conversation'
import { ToolApprovalDecision } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import {
  getToolPresentation,
  getToolSourceLabel,
  humanizeIdentifier,
} from '@/utils/toolActivityPresentation'

interface ToolApprovalCardProps {
  messageId: string | number
  toolCall: ToolCall
}

const describeValue = (value: unknown) =>
  typeof value === 'string' ? value : JSON.stringify(value)

/** A step the AI prepared and may only run once the user approves it. */
export const ToolApprovalCard = ({
  messageId,
  toolCall,
}: ToolApprovalCardProps) => {
  const dispatch = useAppDispatch()
  const [sent, setSent] = useState<ToolApprovalDecision | null>(null)
  const { title } = getToolPresentation(toolCall.toolName)
  const details = Object.entries(toolCall.arguments ?? {})

  const answer = async (decision: ToolApprovalDecision) => {
    setSent(decision)
    const result = await dispatch(
      answerToolApproval({
        messageId: Number(messageId),
        toolCallId: toolCall.id,
        toolName: toolCall.toolName,
        decision,
      })
    )
    if (answerToolApproval.rejected.match(result)) {
      setSent(null)
      toast.error(result.payload ?? 'Could not send your answer.')
    }
  }

  const button = (
    decision: ToolApprovalDecision,
    label: string,
    variant: 'default' | 'outline' | 'ghost'
  ) => (
    <Button
      type='button'
      size='sm'
      className='h-auto min-h-8 max-w-full text-left whitespace-normal'
      variant={variant}
      disabled={sent !== null}
      onClick={() => answer(decision)}
    >
      {sent === decision && <Loader2 className='animate-spin' />}
      {label}
    </Button>
  )

  return (
    <section
      aria-label={`Approval needed: ${title}`}
      className='rounded-lg border border-primary/40 bg-card p-3'
    >
      <div className='flex items-center gap-2'>
        <MCPServerLogo slug={toolCall.serverSlug} size={18} />
        <p className='min-w-0 text-sm font-medium text-foreground'>
          {title}
          <span className='font-normal text-muted-foreground'>
            {' '}
            in {getToolSourceLabel(toolCall.serverSlug)}
          </span>
        </p>
      </div>
      {details.length > 0 && (
        <dl className='mt-2 max-h-56 space-y-1.5 overflow-y-auto rounded-md bg-muted px-3 py-2 text-xs'>
          {details.map(([name, value]) => (
            <div key={name}>
              <dt className='text-muted-foreground'>
                {humanizeIdentifier(name.replace(/([a-z])([A-Z])/g, '$1 $2'))}
              </dt>
              <dd className='break-words whitespace-pre-wrap text-foreground'>
                {describeValue(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className='mt-3 flex flex-wrap items-center gap-2'>
        {button(ToolApprovalDecision.APPROVE, 'Approve', 'default')}
        {button(ToolApprovalDecision.SKIP, 'Skip', 'outline')}
        {button(
          ToolApprovalDecision.APPROVE_IN_CHAT,
          'Always approve in this chat',
          'ghost'
        )}
      </div>
    </section>
  )
}
