import { useState } from 'react'
import { isDeleteAction } from '@/constants/assistant'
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
import { CardNote } from './CardFace'
import { PROPOSAL_ICONS } from './cardIcons'
import { ProposalActionRow } from './ProposalActionRow'
import { CommandButton } from './CommandButton'
import { ProposalFrame } from './ProposalFrame'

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
  const busy = useAppSelector(
    (state) => state.assistant.busyProposals[proposal.id]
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
  const isOutline = isPlan && !isOpen
  // A long plan starts as an outline, which never leaves out what needs a second look.
  const shown = proposal.actions.filter(
    ({ type, canUndo, notice }, index) =>
      !isOutline ||
      index < ROWS_SHOWN ||
      isDeleteAction(type) ||
      !canUndo ||
      notice
  )

  const button = (command: ProposalCommand, label: string, isMain = false) => (
    <CommandButton
      proposalId={proposal.id}
      command={command}
      onRun={run}
      main={isMain}
    >
      {label}
    </CommandButton>
  )

  const footer = (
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
    <ProposalFrame
      proposal={proposal}
      icon={PROPOSAL_ICONS[proposal.actions[0].type]}
      isFlat={isFlat}
      onRun={run}
      footer={footer}
    >
      <ul
        className={cn(
          'mt-3 space-y-2.5',
          !isOutline && 'max-h-72 overflow-y-auto pr-1',
          isPutAside && 'opacity-60'
        )}
      >
        {shown.map((action) => (
          <ProposalActionRow
            key={action.id}
            action={action}
            isOutline={isOutline}
            // One change is applied and undone with the buttons below.
            canToggle={isOpen && !isPutAside}
            disabled={!!busy || isPutAside}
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
            : proposal.actions.length > shown.length
              ? `See all ${proposal.actions.length} changes`
              : 'Show details'}
        </button>
      )}
    </ProposalFrame>
  )
}
