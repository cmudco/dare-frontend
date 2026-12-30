import { ChevronRight } from 'lucide-react'
import type { ArtifactKind } from '@/utils/constants/artifact'
import { traitsOf } from './kinds'
import { PANEL_ID } from './usePanelFocus'

interface ArtifactCardProps {
  kind: ArtifactKind
  title: string
  /** Follows the name of the kind, such as "version 2". */
  detail?: string
  /** The code block it shows is still being written. */
  disabled?: boolean
  onOpen: () => void
}

/** Something made in a reply or a workflow; a click opens it beside. */
const ArtifactCard = ({
  kind,
  title,
  detail,
  disabled,
  onOpen,
}: ArtifactCardProps) => {
  const { label, icon: Icon } = traitsOf(kind)
  return (
    <button
      type='button'
      aria-controls={PANEL_ID}
      disabled={disabled}
      onClick={onOpen}
      className='not-prose my-3 flex w-full max-w-md cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-ring hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none'
    >
      <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
        <Icon className='size-5' />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-sm font-medium text-foreground'>
          {title}
        </span>
        <span className='mt-0.5 block text-xs text-muted-foreground'>
          {detail ? `${label}, ${detail}` : label}
        </span>
      </span>
      <ChevronRight className='size-4 shrink-0 text-muted-foreground' />
    </button>
  )
}

export default ArtifactCard
