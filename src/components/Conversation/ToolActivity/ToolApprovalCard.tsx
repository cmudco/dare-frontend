import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { answerToolApprovals } from '@/redux/asyncThunks/toolApproval'
import { useAppDispatch } from '@/redux/hooks'
import type { ToolCall } from '@/redux/types/conversation'
import { ToolApprovalDecision } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import { ToolApprovalItem } from './ToolApprovalItem'

interface ToolApprovalCardProps {
  messageId: string | number
  /** Every call of the step that waits for the user. */
  toolCalls: ToolCall[]
}

/** The calls the AI prepared, which run only once the user approves them. */
export const ToolApprovalCard = ({
  messageId,
  toolCalls,
}: ToolApprovalCardProps) => {
  const dispatch = useAppDispatch()
  const [sent, setSent] = useState<ToolApprovalDecision | null>(null)
  const [leftOut, setLeftOut] = useState<string[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [changes, setChanges] = useState<
    Record<string, Record<string, unknown>>
  >({})
  const several = toolCalls.length > 1
  const included = toolCalls.filter(({ id }) => !leftOut.includes(id)).length

  const answer = async (decision: ToolApprovalDecision) => {
    setSent(decision)
    const result = await dispatch(
      answerToolApprovals({
        messageId: Number(messageId),
        answers: toolCalls.map(({ id }) =>
          leftOut.includes(id) || decision === ToolApprovalDecision.SKIP
            ? { toolCallId: id, decision: ToolApprovalDecision.SKIP }
            : { toolCallId: id, decision, arguments: changes[id] }
        ),
      })
    )
    if (answerToolApprovals.rejected.match(result)) {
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
      disabled={
        sent !== null ||
        (decision !== ToolApprovalDecision.SKIP &&
          (editingId !== null || included === 0))
      }
      onClick={() => answer(decision)}
    >
      {sent === decision && <Loader2 className='animate-spin' />}
      {label}
    </Button>
  )

  return (
    <section
      aria-label='Approval needed'
      className='rounded-lg border border-primary/40 bg-card p-3'
    >
      <div className='space-y-3'>
        {toolCalls.map((toolCall) => (
          <ToolApprovalItem
            key={toolCall.id}
            toolCall={toolCall}
            toolArguments={changes[toolCall.id] ?? toolCall.arguments ?? {}}
            changed={toolCall.id in changes}
            editing={editingId === toolCall.id}
            onEditingChange={(editing) =>
              setEditingId(editing ? toolCall.id : null)
            }
            onArgumentsChange={(toolArguments) => {
              setChanges({ ...changes, [toolCall.id]: toolArguments })
              setEditingId(null)
            }}
            disabled={sent !== null}
            selection={
              several
                ? {
                    checked: !leftOut.includes(toolCall.id),
                    onChange: (checked) =>
                      setLeftOut(
                        checked
                          ? leftOut.filter((id) => id !== toolCall.id)
                          : [...leftOut, toolCall.id]
                      ),
                  }
                : undefined
            }
          />
        ))}
      </div>
      <div className='mt-3 flex flex-wrap items-center gap-2'>
        {button(
          ToolApprovalDecision.APPROVE,
          several ? `Approve ${included}` : 'Approve',
          'default'
        )}
        {button(
          ToolApprovalDecision.SKIP,
          several ? 'Skip all' : 'Skip',
          'outline'
        )}
        {button(
          ToolApprovalDecision.APPROVE_IN_CHAT,
          'Always approve in this chat',
          'ghost'
        )}
      </div>
    </section>
  )
}
