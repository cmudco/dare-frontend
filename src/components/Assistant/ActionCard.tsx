import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { waitingQuestions } from '@/constants/assistant'
import { cn } from '@/lib/utils'
import { runProposalCommand } from '@/redux/asyncThunks/assistant'
import { questionPrepared } from '@/redux/conversationSlice'
import { useAppDispatch } from '@/redux/hooks'
import type {
  ActionRun,
  AssistantProposal,
  ProposalAction,
} from '@/schemas/assistantSocket'
import {
  ActionEffect,
  ProposalActionStatus,
  ProposalCommand,
} from '@/utils/constants/assistant'
import { CardNote } from './CardFace'
import { iconOfArea } from './cardIcons'
import { PillButton } from './PillButton'
import { CommandButton } from './CommandButton'
import { ProposalFrame } from './ProposalFrame'

const priceLabel = (usd: number | null) => {
  if (usd === null) return 'Costs money; the price is not known yet'
  return usd < 0.01 ? 'Costs less than $0.01' : `Costs about $${usd.toFixed(2)}`
}

/** What the user should know before pressing the button. */
const warningsFor = (
  { effect, priceUsd, seenByOthers }: ActionRun,
  canUndo: boolean
) =>
  [
    effect === ActionEffect.SPENDS && priceLabel(priceUsd),
    effect === ActionEffect.SHARES && 'Changes who can see this',
    seenByOthers && 'Other people can see this change',
    // What is new can be deleted on its own page.
    effect !== ActionEffect.ADDS && !canUndo && 'Cannot be undone',
  ].filter(Boolean)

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
      <dt className='text-xs text-muted-foreground'>{label}</dt>
      <dd
        className={cn(
          'text-sm leading-relaxed break-words whitespace-pre-wrap',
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
  const isDone = action.status === ProposalActionStatus.APPLIED
  const warnings = isDone ? [] : warningsFor(run, action.canUndo)

  const send = async (command: ProposalCommand) => {
    const result = await dispatch(
      runProposalCommand({
        proposalId: proposal.id,
        command,
        priceUsd: command === ProposalCommand.APPLY ? run.priceUsd : undefined,
      })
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
      dispatch(questionPrepared(draft))
    )
    if (ran.goesThere) navigate(ran.page)
  }

  const button = (command: ProposalCommand, label: string, isMain = false) => (
    <CommandButton
      proposalId={proposal.id}
      command={command}
      onRun={send}
      main={isMain}
    >
      {label}
    </CommandButton>
  )

  const footer = isDone ? (
    <>
      <CardNote isDone>Done</CardNote>
      {action.canUndo && button(ProposalCommand.UNDO, 'Undo')}
      {run.page && (
        <PillButton main onClick={() => navigate(run.page)}>
          Open
        </PillButton>
      )}
    </>
  ) : (
    <>
      {button(ProposalCommand.DISCARD, 'Not now')}
      {button(ProposalCommand.APPLY, run.button, true)}
    </>
  )

  return (
    <ProposalFrame
      proposal={proposal}
      icon={iconOfArea(run.area)}
      isFlat={isFlat}
      onRun={send}
      footer={footer}
    >
      {run.details.length > 0 && (
        <dl className='mt-3 space-y-2.5'>
          {run.details.map((detail) => (
            <Detail key={detail.label} {...detail} />
          ))}
        </dl>
      )}
      {warnings.length > 0 && (
        <p className='mt-3 text-xs font-medium text-foreground'>
          {warnings.join(' · ')}
        </p>
      )}
      {!isDone && action.notice && (
        <p className='mt-1 text-xs text-muted-foreground'>{action.notice}</p>
      )}
      {action.notes.map((note) => (
        <p key={note} role='alert' className='mt-3 text-xs text-destructive'>
          {note}
        </p>
      ))}
    </ProposalFrame>
  )
}
