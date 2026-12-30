import { Check, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PROPOSAL_ICONS } from './cardIcons'
import { ProposedAgentDetails } from './ProposedAgentDetails'
import { isDeleteAction, proposalActionTitle } from '@/constants/assistant'
import type { ProposalAction } from '@/schemas/assistantSocket'
import { ProposalActionStatus } from '@/utils/constants/assistant'

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? '' : 's'}`

interface ProposalActionRowProps {
  action: ProposalAction
  /** Only what it does, without what it does it to; a delete always says that. */
  isOutline: boolean
  /** False once the proposal is discarded: rows are shown but not actionable. */
  canToggle: boolean
  disabled: boolean
  busy: boolean
  onToggle: () => void
  /** create_agent only: the offered model chosen in the card. */
  chosenModelRef: string | null
  onChooseModel: (modelRef: string) => void
}

/** One proposed change; an opened plan gives each its own Apply or Undo. */
export function ProposalActionRow({
  action,
  isOutline,
  canToggle,
  disabled,
  busy,
  onToggle,
  chosenModelRef,
  onChooseModel,
}: ProposalActionRowProps) {
  const applied = action.status === ProposalActionStatus.APPLIED
  const title = proposalActionTitle(action)
  const destructive = isDeleteAction(action.type)
  const Icon = applied ? Check : PROPOSAL_ICONS[action.type]
  const items = [
    ...action.files.map((file) => file.name),
    ...action.conversations.map((chat) => chat.title || 'Untitled chat'),
  ]
  const counts = [
    action.files.length > 0 && plural(action.files.length, 'file'),
    action.conversations.length > 0 &&
      plural(action.conversations.length, 'chat'),
  ].filter(Boolean)
  const hints = [
    action.notice,
    !action.canUndo && 'Cannot be undone.',
    destructive && action.canUndo && 'You can undo this after applying it.',
  ].filter(Boolean)

  return (
    <li className='space-y-1'>
      <div className='flex items-start gap-1.5 text-sm font-medium text-foreground'>
        <Icon
          className={cn(
            'mt-[3px] h-3.5 w-3.5 shrink-0',
            applied
              ? 'text-primary'
              : destructive
                ? 'text-destructive'
                : 'text-muted-foreground'
          )}
        />
        <span
          className={cn(
            'min-w-0 break-words',
            applied && 'text-muted-foreground'
          )}
        >
          {title}
        </span>
        {action.isNew && !applied && (
          <Badge variant='secondary' className='mt-0.5 px-1.5 py-0 text-[10px]'>
            new
          </Badge>
        )}
        {counts.length > 0 && (
          <span className='ml-auto shrink-0 text-xs leading-5 text-muted-foreground'>
            {counts.join(' · ')}
          </span>
        )}
        {canToggle && !(applied && !action.canUndo) && (
          <Button
            type='button'
            size='sm'
            variant={applied ? 'ghost' : 'outline'}
            className={cn(
              'h-6 shrink-0 px-2 text-[11px]',
              !counts.length && 'ml-auto'
            )}
            disabled={disabled}
            onClick={onToggle}
            aria-label={`${applied ? 'Undo' : 'Apply'}: ${title}`}
          >
            {busy && <Loader2 className='mr-1 h-3 w-3 animate-spin' />}
            {applied ? 'Undo' : 'Apply'}
          </Button>
        )}
      </div>
      {items.length > 0 && (!isOutline || destructive) && (
        <p
          className={cn(
            'pl-5 text-xs break-words text-muted-foreground',
            isOutline && 'line-clamp-2'
          )}
        >
          {items.join(', ')}
        </p>
      )}
      {action.description && (
        <p className='pl-5 text-[11px] text-muted-foreground'>
          {action.description}
        </p>
      )}
      {action.agent && chosenModelRef && (
        <ProposedAgentDetails
          agent={action.agent}
          applied={applied}
          chosenModelRef={chosenModelRef}
          onChoose={onChooseModel}
          disabled={disabled}
        />
      )}
      {!applied && hints.length > 0 && (
        <p className='pl-5 text-[11px] text-muted-foreground'>
          {hints.join(' ')}
        </p>
      )}
      {action.notes.map((note) => (
        <p key={note} className='pl-5 text-[11px] text-muted-foreground'>
          {note}
        </p>
      ))}
    </li>
  )
}
