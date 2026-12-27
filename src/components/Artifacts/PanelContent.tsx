import { createPortal } from 'react-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import { selectIsReadOnly } from '@/redux/assessmentSlice'
import { useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import CopyButton from './CopyButton'
import DownloadMenu from './DownloadMenu'
import FrameView from './FrameView'
import { KINDS } from './kinds'
import { lazyPart } from './lazyPart'
import LegacyView from './legacy/LegacyView'
import Notice from './Notice'
import PartBoundary from './PartBoundary'

const SourceEditor = lazyPart(() => import('./SourceEditor'))

interface PanelContentProps {
  artifact: Artifact
  /** Where the panel has its buttons. */
  actions: HTMLElement
}

const Content = ({ artifact, actions }: PanelContentProps) => {
  const { loaded, hasFailed, retry } = useArtifactContent(artifact)
  const isEditing = useAppSelector((state) => state.artifact.isEditing)
  const isReadOnly = useAppSelector(selectIsReadOnly)
  const { frame, source } = KINDS[artifact.kind]

  if (hasFailed)
    return (
      <Notice
        text='This version did not load.'
        onRetry={retry}
        className='h-full justify-center p-6'
      />
    )
  if (!loaded) return <Skeleton className='m-4 h-64' />
  if (isEditing && !isReadOnly)
    return <SourceEditor artifact={loaded} actions={actions} />
  if (frame)
    return <FrameView kind={frame} artifact={loaded} actions={actions} />
  return (
    <>
      <LegacyView artifact={loaded} />
      {createPortal(
        <>
          {source && <CopyButton text={loaded.content} />}
          <DownloadMenu artifact={loaded} />
        </>,
        actions
      )}
    </>
  )
}

/** One version: what came of its source, or the source itself. */
const PanelContent = (props: PanelContentProps) => (
  <PartBoundary>
    <Content {...props} />
  </PartBoundary>
)

export default PanelContent
