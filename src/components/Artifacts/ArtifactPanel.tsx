import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Maximize2, Minimize2, Pencil, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  closeArtifact,
  selectOpenArtifact,
  setEditing,
  setFullScreen,
} from '@/redux/artifactSlice'
import { selectIsReadOnly } from '@/redux/assessmentSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import ActionButton from './ActionButton'
import DiscardDialog from './DiscardDialog'
import { traitsOf } from './kinds'
import PanelContent from './PanelContent'
import PanelResizer from './PanelResizer'
import { PANEL_ID, usePanelFocus } from './usePanelFocus'
import { usePanelShare } from './usePanelShare'
import { useStrayClicks } from './useStrayClicks'
import VersionMenu from './VersionMenu'

const Panel = ({ artifact }: { artifact: Artifact }) => {
  const dispatch = useAppDispatch()
  const isEditing = useAppSelector((state) => state.artifact.isEditing)
  const isFullScreen = useAppSelector((state) => state.artifact.isFullScreen)
  const isReadOnly = useAppSelector(selectIsReadOnly)
  const [share, setShare] = usePanelShare()
  // What is open puts its own buttons here.
  const [actions, setActions] = useState<HTMLElement | null>(null)
  const panel = useRef<HTMLElement>(null)
  usePanelFocus(panel, artifact.id, isEditing)

  const { icon: Icon, source } = traitsOf(artifact.kind)
  const canEdit = source && !isReadOnly && !isEditing
  const SizeIcon = isFullScreen ? Minimize2 : Maximize2
  const sizeLabel = isFullScreen ? 'Leave full screen' : 'Full screen'

  const leaveFullScreen = ({ key, defaultPrevented }: KeyboardEvent) => {
    // An open menu takes the key for itself.
    if (key === 'Escape' && !defaultPrevented) dispatch(setFullScreen(false))
  }

  return (
    <aside
      ref={panel}
      id={PANEL_ID}
      aria-label={artifact.title}
      tabIndex={-1}
      onKeyDown={leaveFullScreen}
      style={{ '--share': `${share}%` } as CSSProperties}
      className={cn(
        'flex flex-col bg-background outline-none [anchor-name:--artifact-panel]',
        isFullScreen
          ? 'fixed inset-0 z-50'
          : 'fixed inset-0 z-50 border-border md:absolute md:z-40 lg:relative lg:inset-auto lg:z-auto lg:w-(--share) lg:max-w-[calc(100%-22rem)] lg:shrink-0 lg:border-l'
      )}
    >
      {!isFullScreen && <PanelResizer share={share} onChange={setShare} />}
      <header className='@container border-b border-border'>
        <div className='flex items-center gap-1.5 px-4 py-3'>
          <Icon className='size-5 shrink-0 text-muted-foreground' />
          <div className='mr-2 ml-1.5 min-w-0 flex-1'>
            <h2 className='truncate text-sm font-semibold text-foreground'>
              {artifact.title}
            </h2>
            <VersionMenu artifact={artifact} />
          </div>
          {canEdit && (
            <ActionButton
              icon={Pencil}
              label='Edit'
              onClick={() => dispatch(setEditing(true))}
            />
          )}
          <div ref={setActions} className='flex gap-1.5' />
          <Button
            variant='ghost'
            size='icon'
            className='size-8 shrink-0 max-md:hidden'
            aria-label={sizeLabel}
            title={sizeLabel}
            onClick={() => dispatch(setFullScreen(!isFullScreen))}
          >
            <SizeIcon />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='size-8 shrink-0'
            aria-label='Close'
            title='Close'
            onClick={() => dispatch(closeArtifact())}
          >
            <X />
          </Button>
        </div>
      </header>
      <div className='min-h-0 flex-1'>
        {actions && (
          <PanelContent
            key={artifact.id}
            artifact={artifact}
            actions={actions}
          />
        )}
      </div>
      <DiscardDialog />
    </aside>
  )
}

/** What lies open beside the chat or a workflow. On a phone it covers them. */
const ArtifactPanel = () => {
  const artifact = useAppSelector(selectOpenArtifact)
  useStrayClicks()
  return artifact && <Panel artifact={artifact} />
}

export default ArtifactPanel
