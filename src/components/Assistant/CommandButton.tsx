import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { useAppSelector } from '@/redux/hooks'
import type { ProposalCommand } from '@/utils/constants/assistant'
import { PillButton } from './PillButton'

interface CommandButtonProps {
  proposalId: number
  command: ProposalCommand
  onRun: (command: ProposalCommand) => void
  main?: boolean
  children: ReactNode
}

/** Runs a command on a whole proposal; one runs at a time. */
export const CommandButton = ({
  proposalId,
  command,
  onRun,
  main,
  children,
}: CommandButtonProps) => {
  const busy = useAppSelector(
    (state) => state.assistant.busyProposals[proposalId]
  )
  return (
    <PillButton main={main} disabled={!!busy} onClick={() => onRun(command)}>
      {busy?.command === command && busy.actionId === null && (
        <Loader2 className='h-3.5 w-3.5 animate-spin' />
      )}
      {children}
    </PillButton>
  )
}
