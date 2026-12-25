import { useEffect, useRef } from 'react'
import { Code, FileText, Globe, Pencil, type LucideIcon } from 'lucide-react'
import { MCPServerLogo } from '@/components/MCP/MCPServerLogo'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import type { ToolCall } from '@/redux/types/conversation'
import { ToolCallOrigin } from '@/utils/constants/dareTools'
import { ToolRequest } from '@/utils/constants/interactionMode'
import {
  argumentLabel,
  argumentText,
  getToolPresentation,
  getToolSourceLabel,
} from '@/utils/toolActivityPresentation'
import { ToolArgumentsForm } from './ToolArgumentsForm'

const REQUEST_ICONS: Record<string, LucideIcon | undefined> = {
  [ToolRequest.WEB_SEARCH]: Globe,
  [ToolRequest.WEB_FETCH]: FileText,
  [ToolRequest.CODE_SANDBOX]: Code,
}

interface ToolApprovalItemProps {
  toolCall: ToolCall
  /** What the call will send: the AI's arguments, or the user's changes. */
  toolArguments: Record<string, unknown>
  changed: boolean
  editing: boolean
  onEditingChange: (editing: boolean) => void
  onArgumentsChange: (toolArguments: Record<string, unknown>) => void
  disabled: boolean
  /** Set when several calls wait, so each can be left out. */
  selection?: { checked: boolean; onChange: (checked: boolean) => void }
}

/** One waiting call: which tool, and exactly what it will send. */
export const ToolApprovalItem = ({
  toolCall,
  toolArguments,
  changed,
  editing,
  onEditingChange,
  onArgumentsChange,
  disabled,
  selection,
}: ToolApprovalItemProps) => {
  const { title } = getToolPresentation(toolCall.toolName)
  const details = Object.entries(toolArguments)
  const RequestIcon = REQUEST_ICONS[toolCall.toolName]
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(editing)

  // The form the keyboard was in is gone once editing ends.
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus()
    wasEditing.current = editing
  }, [editing])

  return (
    <div>
      <div className='flex min-h-8 items-center gap-2'>
        {selection && (
          <Checkbox
            checked={selection.checked}
            onCheckedChange={(checked) => selection.onChange(checked === true)}
            disabled={disabled}
            aria-label={`Include ${title}: ${details.map(([, value]) => argumentText(value)).join(', ')}`}
          />
        )}
        {RequestIcon ? (
          <RequestIcon className='h-4 w-4 shrink-0 text-muted-foreground' />
        ) : (
          <MCPServerLogo slug={toolCall.serverSlug} size={18} />
        )}
        <p className='min-w-0 flex-1 text-sm font-medium text-foreground'>
          {title}
          <span className='font-normal text-muted-foreground'>
            {toolCall.origin === ToolCallOrigin.MCP &&
              ` in ${getToolSourceLabel(toolCall.serverSlug)}`}
            {changed && ' · changed by you'}
          </span>
        </p>
        {details.length > 0 && !editing && (
          <Button
            ref={editButton}
            type='button'
            size='sm'
            variant='ghost'
            aria-label={`Edit ${title}`}
            className='h-8 px-2 text-muted-foreground'
            disabled={disabled}
            onClick={() => onEditingChange(true)}
          >
            <Pencil className='h-3.5 w-3.5' />
            Edit
          </Button>
        )}
      </div>
      {RequestIcon && (
        <p className='text-xs text-muted-foreground'>
          Approving allows this for the rest of the reply.
        </p>
      )}
      {editing ? (
        <ToolArgumentsForm
          id={toolCall.id}
          toolArguments={toolArguments}
          onSave={onArgumentsChange}
          onCancel={() => onEditingChange(false)}
        />
      ) : (
        details.length > 0 && (
          <dl className='mt-1 max-h-56 space-y-1.5 overflow-y-auto rounded-md bg-muted px-3 py-2 text-xs'>
            {details.map(([name, value]) => (
              <div key={name}>
                <dt className='text-muted-foreground'>{argumentLabel(name)}</dt>
                <dd className='break-words whitespace-pre-wrap text-foreground'>
                  {argumentText(value)}
                </dd>
              </div>
            ))}
          </dl>
        )
      )}
    </div>
  )
}
