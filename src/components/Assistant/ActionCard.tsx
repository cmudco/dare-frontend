import { useState } from 'react'
import {
  Bot,
  Brain,
  Check,
  FileText,
  FolderOpen,
  Loader2,
  MessageSquare,
  NotebookPen,
  PencilLine,
  Send,
  Share2,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { waitingQuestions } from '@/constants/assistant'
import { cn } from '@/lib/utils'
import { runProposalCommand } from '@/redux/asyncThunks/assistant'
import { saveDraftForConversation } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type {
  ActionRun,
  AssistantProposal,
  ProposalAction,
} from '@/schemas/assistantSocket'
import {
  ActionEffect,
  ProposalActionStatus,
  ProposalCommand,
  ProposalStatus,
} from '@/utils/constants/assistant'
import { PillButton } from './PillButton'

// The areas of the backend's action catalog; the rest share one icon.
const AREA_ICONS: Record<string, LucideIcon> = {
  Chats: MessageSquare,
  Files: FileText,
  'Knowledge graphs': Share2,
  Projects: FolderOpen,
  Prompts: NotebookPen,
  Agents: Bot,
  Workflows: Workflow,
  Memory: Brain,
  Sharing: Send,
}

const priceLabel = (usd: number) =>
  usd < 0.01 ? 'Costs less than $0.01' : `Costs about $${usd.toFixed(2)}`

/** What the user should know before pressing the button, if anything. */
const warningFor = (
  { effect, priceUsd, seenByOthers }: ActionRun,
  canUndo: boolean
) => {
  if (effect === ActionEffect.SPENDS) return priceLabel(priceUsd ?? 0)
  if (effect === ActionEffect.SHARES) return 'Changes who can see this'
  if (seenByOthers) return 'Other people can see this change'
  if (effect === ActionEffect.CHANGES && !canUndo) return 'Cannot be undone'
  return null
}

interface DetailProps {
  label: string
  value: string
}

/** One thing the action will use; a long text opens on a press. */
const Detail = ({ label, value }: DetailProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const isLong = value.length > 160 || value.split('\n').length > 3
  return (
    <div>
      <dt className='text-[11px] text-muted-foreground'>{label}</dt>
      <dd
        className={cn(
          'text-[13px] leading-relaxed break-words whitespace-pre-wrap',
          isLong && !isOpen && 'line-clamp-3',
          isOpen && 'max-h-72 overflow-y-auto'
        )}
      >
        {isOpen ? value : value.replace(/\n\s*\n/g, '\n')}
      </dd>
      {isLong && (
        <button
          type='button'
          className='mt-0.5 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline'
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
        >
          {isOpen ? 'Show less' : 'Show all'}
        </button>
      )}
    </div>
  )
}

interface ActionCardProps {
  proposal: AssistantProposal
  action: ProposalAction
  run: ActionRun
  /** Already on a card that says what it is for. */
  isFlat?: boolean
}

/** One thing Ask DARE can do for the user: what it is, and the button that does it. */
export const ActionCard = ({
  proposal,
  action,
  run,
  isFlat = false,
}: ActionCardProps) => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const busy = useAppSelector((state) =>
    state.assistant.busyProposal?.proposalId === proposal.id
      ? state.assistant.busyProposal.command
      : null
  )
  const isDone = action.status === ProposalActionStatus.APPLIED
  const isPutAside = proposal.status === ProposalStatus.DISCARDED
  const warning = isDone ? null : warningFor(run, action.canUndo)
  const Icon = AREA_ICONS[run.area] ?? PencilLine

  const send = async (command: ProposalCommand) => {
    const result = await dispatch(
      runProposalCommand({ proposalId: proposal.id, command })
    )
    if (!runProposalCommand.fulfilled.match(result)) return
    const [{ status, run: ran }] = result.payload.actions
    if (
      command !== ProposalCommand.APPLY ||
      status !== ProposalActionStatus.APPLIED ||
      !ran
    )
      return
    waitingQuestions([result.payload]).forEach((draft) =>
      dispatch(saveDraftForConversation(draft))
    )
    if (ran.goesThere) navigate(ran.page)
  }

  const commandButton = (
    command: ProposalCommand,
    label: string,
    isMain = false
  ) => (
    <PillButton
      main={isMain}
      className='h-9'
      disabled={busy !== null}
      onClick={() => send(command)}
    >
      {busy === command && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
      {label}
    </PillButton>
  )

  return (
    <section
      aria-label={proposal.summary}
      className={cn('mt-3', !isFlat && 'rounded-2xl border border-border p-4')}
    >
      <div className={cn(isPutAside && 'opacity-60')}>
        <p className='flex items-start gap-2 text-sm font-semibold'>
          <Icon className='mt-0.5 h-4 w-4 shrink-0' aria-hidden />
          <span className='min-w-0 break-words'>{proposal.summary}</span>
        </p>
        {run.details.length > 0 && (
          <dl className='mt-3 space-y-2.5'>
            {run.details.map((detail) => (
              <Detail key={detail.label} {...detail} />
            ))}
          </dl>
        )}
        {warning && (
          <p className='mt-3 text-xs font-medium text-foreground'>{warning}</p>
        )}
        {action.notes.map((note) => (
          <p key={note} role='alert' className='mt-3 text-xs text-destructive'>
            {note}
          </p>
        ))}
      </div>

      <div className='mt-3.5 flex items-center gap-2'>
        {isPutAside && (
          <>
            <span className='mr-auto text-[11px] text-muted-foreground'>
              Put aside
            </span>
            {commandButton(ProposalCommand.RESTORE, 'Bring back')}
          </>
        )}
        {isDone && (
          <>
            <span className='mr-auto flex items-center gap-1 text-[11px] text-muted-foreground'>
              <Check className='h-3 w-3' />
              Done
            </span>
            {action.canUndo && commandButton(ProposalCommand.UNDO, 'Undo')}
            {run.page && (
              <PillButton
                main
                className='h-9'
                onClick={() => navigate(run.page)}
              >
                Open
              </PillButton>
            )}
          </>
        )}
        {!isDone && !isPutAside && (
          <>
            {commandButton(ProposalCommand.DISCARD, 'Not now')}
            {commandButton(ProposalCommand.APPLY, run.button, true)}
          </>
        )}
      </div>
    </section>
  )
}
