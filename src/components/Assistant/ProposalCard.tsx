import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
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
import { PillButton } from './PillButton'
import { ProposalActionRow } from './ProposalActionRow'

interface ProposalCardProps {
  proposal: AssistantProposal
  /** Already on a card that says what it is for. */
  isFlat?: boolean
}

export function ProposalCard({ proposal, isFlat = false }: ProposalCardProps) {
  const dispatch = useAppDispatch()
  const busy = useAppSelector((state) =>
    state.assistant.busyProposal?.proposalId === proposal.id
      ? state.assistant.busyProposal
      : null
  )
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
  const discarded = proposal.status === ProposalStatus.DISCARDED
  const anyApplied = proposal.actions.some(
    (action) => action.status === ProposalActionStatus.APPLIED
  )
  const allApplied = proposal.status === ProposalStatus.APPLIED
  const canUndo = proposal.actions.some(
    (action) => action.canUndo && action.status === ProposalActionStatus.APPLIED
  )

  const footerButton = (
    command: ProposalCommand,
    label: string,
    isMain = false
  ) => (
    <PillButton
      main={isMain}
      className='h-9'
      disabled={busy !== null}
      onClick={() => run(command)}
    >
      {busy?.actionId === null && busy.command === command && (
        <Loader2 className='h-3.5 w-3.5 animate-spin' />
      )}
      {label}
    </PillButton>
  )

  return (
    <div
      className={cn('mt-3', !isFlat && 'rounded-2xl border border-border p-4')}
    >
      {!isFlat && (
        <p className='text-sm font-semibold text-foreground'>
          {proposal.summary}
        </p>
      )}
      <ul
        className={`mt-2 max-h-72 space-y-2.5 overflow-y-auto pr-1 ${discarded ? 'opacity-60' : ''}`}
      >
        {proposal.actions.map((action) => (
          <ProposalActionRow
            key={action.id}
            action={action}
            // One change is applied and undone with the buttons below.
            canToggle={!discarded && proposal.actions.length > 1}
            disabled={busy !== null}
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

      <div className='mt-3.5 flex items-center gap-2'>
        {discarded && (
          <>
            <span className='mr-auto text-[11px] text-muted-foreground'>
              Discarded
            </span>
            {footerButton(ProposalCommand.RESTORE, 'Restore')}
          </>
        )}
        {!discarded && allApplied && (
          <span className='mr-auto flex items-center gap-1 text-[11px] text-muted-foreground'>
            <Check className='h-3 w-3' />
            {proposal.actions.length > 1 ? 'All changes applied' : 'Applied'}
          </span>
        )}
        {!discarded &&
          !anyApplied &&
          footerButton(ProposalCommand.DISCARD, 'Discard')}
        {!discarded &&
          canUndo &&
          footerButton(
            ProposalCommand.UNDO,
            proposal.actions.length > 1 ? 'Undo all' : 'Undo'
          )}
        {!discarded &&
          !allApplied &&
          footerButton(
            ProposalCommand.APPLY,
            anyApplied
              ? 'Apply the rest'
              : proposal.actions.length > 1
                ? 'Apply all'
                : 'Apply',
            true
          )}
      </div>
    </div>
  )
}
