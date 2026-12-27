import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import type { Artifact, ArtifactSidecarTab } from '@/redux/types/artifact'
import { isEditableArtifact } from '@/utils/artifactEditing'
import ArtifactRenderer from './ArtifactRenderer'
import CodeArtifactWorkspace from './CodeArtifactWorkspace'
import FrameView from './FrameView'
import { KINDS } from './kinds'

interface ArtifactViewProps {
  artifact: Artifact
  view: Exclude<ArtifactSidecarTab, 'all'>
  readOnly: boolean
}

/** One version in the panel. */
const ArtifactView = ({ artifact, view, readOnly }: ArtifactViewProps) => {
  const { loaded, hasFailed, retry } = useArtifactContent(artifact)
  const { frame } = KINDS[artifact.kind]

  if (hasFailed) {
    return (
      <div className='flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground'>
        This version did not load.
        <Button variant='outline' size='sm' onClick={retry}>
          Try again
        </Button>
      </div>
    )
  }
  if (!loaded) return <Skeleton className='m-4 h-64' />
  if (frame) return <FrameView kind={frame} artifact={loaded} />
  if (isEditableArtifact(loaded)) {
    return (
      <CodeArtifactWorkspace
        artifact={loaded}
        view={view}
        readOnly={readOnly}
      />
    )
  }
  return <ArtifactRenderer artifact={loaded} />
}

export default ArtifactView
