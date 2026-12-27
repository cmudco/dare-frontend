import { lazy } from 'react'
import { createPortal } from 'react-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import { selectIsReadOnly } from '@/redux/assessmentSlice'
import { useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import FrameView from './FrameView'
import { traitsOf } from './kinds'
import Notice from './Notice'
import PartBoundary from './PartBoundary'
import SourceActions from './SourceActions'

const SourceEditor = lazy(() => import('./SourceEditor'))

interface PanelContentProps {
  artifact: Artifact
  /** Where the panel has its buttons. */
  actions: HTMLElement
}

const Content = ({ artifact, actions }: PanelContentProps) => {
  const { loaded, hasFailed, retry } = useArtifactContent(artifact)
  const isEditing = useAppSelector((state) => state.artifact.isEditing)
  const isReadOnly = useAppSelector(selectIsReadOnly)
  const { frame, source, View } = traitsOf(artifact.kind)
  const extension = source?.(artifact.language)

  if (hasFailed)
    return (
      <Notice
        text='This version did not load.'
        onRetry={retry}
        className='h-full justify-center p-6'
      />
    )
  if (!loaded) return <Skeleton className='m-4 h-64' />
  if (extension && isEditing && !isReadOnly)
    return <SourceEditor artifact={loaded} extension={extension} />
  if (frame)
    return <FrameView kind={frame} artifact={loaded} actions={actions} />
  return (
    <>
      <View artifact={loaded} actions={actions} />
      {extension &&
        createPortal(
          <SourceActions artifact={loaded} extension={extension} />,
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
