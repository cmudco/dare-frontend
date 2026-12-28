import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { hubCardClass } from '@/constants/assistant'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { runProposalCommand } from '@/redux/asyncThunks/assistant'
import type {
  AssistantProposal,
  ProposalAction,
} from '@/schemas/assistantSocket'
import {
  ProposalActionStatus,
  ProposalCommand,
  ProposalStatus,
} from '@/utils/constants/assistant'
import { CardFace, CardNote, cardIconClass } from './CardFace'
import { PillButton } from './PillButton'
import { ProposalActionRow } from './ProposalActionRow'
import { PROPOSAL_ICONS } from './proposalIcons'

// Rows of a plan that show before it is opened.
const ROWS_SHOWN = 3

interface ProposalCardProps {
  proposal: AssistantProposal
  /** Already on a card that says what it is for. */
  isFlat?: boolean
}

/** Changes that belong together, as one decision. */
export function ProposalCard({ proposal, isFlat = false }: ProposalCardProps) {
  const dispatch = useAppDispatch()
  const busy = useAppSelector((state) =>
    state.assistant.busyProposal?.proposalId === proposal.id
      ? state.assistant.busyProposal
      : null
  )
  const [isOpen, setIsOpen] = useState(false)
  // Picks made in the card, by action id; unpicked agents use their first option.
  const [picks, setPicks] = useState<Record<string, string>>({})
  const chosenModel = (action: ProposalAction) =>
    action.agent
      ? (action.agent.selectedModelRef ??
        picks[action.id] ??
        action.agent.options[0].modelRef)
      : null
  const modelChoicesFor = (actions: ProposalAction[]) =>
    Object.fromEntries(
      actions.flatMap((action) => {
        const modelRef = chosenModel(action)
        return modelRef ? [[action.id, modelRef]] : []
      })
    )
  const run = (command: ProposalCommand, action?: ProposalAction) =>
    dispatch(
      runProposalCommand({
        proposalId: proposal.id,
        command,
        actionId: action?.id,
        modelChoices:
          command === ProposalCommand.APPLY
            ? modelChoicesFor(action ? [action] : proposal.actions)
            : undefined,
      })
    )
  const isPutAside = proposal.status === ProposalStatus.DISCARDED
  const anyApplied = proposal.actions.some(
    (action) => action.status === ProposalActionStatus.APPLIED
  )
  const allApplied = proposal.status === ProposalStatus.APPLIED
  const canUndo = proposal.actions.some(
    (action) => action.canUndo && action.status === ProposalActionStatus.APPLIED
  )

  const isPlan = proposal.actions.length > 1
  // A long plan starts as an outline; the details are one press away.
  const shown = isOpen
    ? proposal.actions
    : proposal.actions.slice(0, ROWS_SHOWN)
  const Icon = PROPOSAL_ICONS[proposal.actions[0].type]

  const button = (command: ProposalCommand, label: string, isMain = false) => (
    <PillButton
      main={isMain}
      disabled={busy !== null}
      onClick={() => run(command)}
    >
      {busy?.actionId === null && busy.command === command && (
        <Loader2 className='h-3.5 w-3.5 animate-spin' />
      )}
      {label}
    </PillButton>
  )

  const footer = isPutAside ? (
    <>
      <CardNote>Put aside</CardNote>
      {button(ProposalCommand.RESTORE, 'Bring back')}
    </>
  ) : (
    <>
      {allApplied && <CardNote isDone>Done</CardNote>}
      {!anyApplied && button(ProposalCommand.DISCARD, 'Not now')}
      {canUndo && button(ProposalCommand.UNDO, isPlan ? 'Undo all' : 'Undo')}
      {!allApplied &&
        button(
          ProposalCommand.APPLY,
          anyApplied ? 'Apply the rest' : isPlan ? 'Apply all' : 'Apply',
          true
        )}
    </>
  )

  return (
    <section
      aria-label={proposal.summary}
      className={cn('mt-3', !isFlat && hubCardClass)}
    >
      <CardFace
        icon={<Icon className={cardIconClass} aria-hidden />}
        title={proposal.summary}
        footer={footer}
      >
        <ul
          className={cn(
            'mt-3 space-y-2.5',
            isOpen && 'max-h-72 overflow-y-auto pr-1',
            isPutAside && 'opacity-60'
          )}
        >
          {shown.map((action) => (
            <ProposalActionRow
              key={action.id}
              action={action}
              isOutline={isPlan && !isOpen}
              // One change is applied and undone with the buttons below.
              canToggle={isOpen && !isPutAside}
              disabled={busy !== null || isPutAside}
              busy={busy?.actionId === action.id}
              onToggle={() =>
                run(
                  action.status === ProposalActionStatus.APPLIED
                    ? ProposalCommand.UNDO
                    : ProposalCommand.APPLY,
                  action
                )
              }
              chosenModelRef={chosenModel(action)}
              onChooseModel={(modelRef) =>
                setPicks((current) => ({ ...current, [action.id]: modelRef }))
              }
            />
          ))}
        </ul>
        {isPlan && (
          <button
            type='button'
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className='mt-2.5 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline'
          >
            {isOpen
              ? 'Show less'
              : proposal.actions.length > ROWS_SHOWN
                ? `See all ${proposal.actions.length} changes`
                : 'Show details'}
          </button>
        )}
      </CardFace>
    </section>
  )
}
