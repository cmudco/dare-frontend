import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { hubCardClass } from '@/constants/assistant'
import { cn } from '@/lib/utils'
import type { AssistantProposal } from '@/schemas/assistantSocket'
import { ProposalCommand, ProposalStatus } from '@/utils/constants/assistant'
import { CardFace, CardNote, cardIconClass } from './CardFace'
import { CommandButton } from './CommandButton'

interface ProposalFrameProps {
  proposal: AssistantProposal
  icon: LucideIcon
  /** Already on a card that says what it is for. */
  isFlat: boolean
  onRun: (command: ProposalCommand) => void
  /** The buttons, unless it was put aside. */
  footer: ReactNode
  children: ReactNode
}

/** The card around what Ask DARE prepared, or the note that it was put aside. */
export const ProposalFrame = ({
  proposal,
  icon: Icon,
  isFlat,
  onRun,
  footer,
  children,
}: ProposalFrameProps) => (
  <section
    aria-label={proposal.summary}
    className={cn('mt-3', !isFlat && hubCardClass)}
  >
    <CardFace
      icon={<Icon className={cardIconClass} aria-hidden />}
      title={proposal.summary}
      footer={
        proposal.status === ProposalStatus.DISCARDED ? (
          <>
            <CardNote>Put aside</CardNote>
            <CommandButton
              proposalId={proposal.id}
              command={ProposalCommand.RESTORE}
              onRun={onRun}
            >
              Bring back
            </CommandButton>
          </>
        ) : (
          footer
        )
      }
    >
      {children}
    </CardFace>
  </section>
)
