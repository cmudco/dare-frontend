import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import { useAskForFix } from '@/hooks/useAskForFix'
import type { Artifact, LoadedArtifact } from '@/redux/types/artifact'
import LockedFrame from './LockedFrame'
import Notice from './Notice'
import { useFrame } from './useFrame'
import VisualActions from './VisualActions'

/** What most visuals take, so that the text below hardly moves. */
const USUAL_HEIGHT = 360

interface InlineVisualProps {
  artifact: Artifact
  /** The model may still put right what failed. */
  isReplyRunning: boolean
}

const Drawing = ({
  artifact,
  isReplyRunning,
}: InlineVisualProps & { artifact: LoadedArtifact }) => {
  const frame = useFrame('visual', artifact)
  const askForFix = useAskForFix(artifact)
  const { title } = artifact

  if (frame.error && !isReplyRunning)
    return (
      <Notice
        text='This visual did not work.'
        onRetry={askForFix}
        className='my-3'
      />
    )
  return (
    <figure
      aria-label={title}
      // The frame has a margin of its own; its words line up with the text.
      className='group/visual not-prose relative -mx-4 mt-2 mb-6'
    >
      <LockedFrame
        frame={frame}
        title={title}
        height={(frame.isDrawn && frame.height) || USUAL_HEIGHT}
      />
      {frame.isDrawn && <VisualActions title={title} frame={frame} />}
    </figure>
  )
}

/** A drawing in a reply, where it was made. */
const InlineVisual = ({ artifact, isReplyRunning }: InlineVisualProps) => {
  const { loaded, hasFailed, retry } = useArtifactContent(artifact)
  if (hasFailed)
    return (
      <Notice
        text='This visual did not load.'
        onRetry={retry}
        className='my-3'
      />
    )
  if (!loaded)
    return <Skeleton className='my-3' style={{ height: USUAL_HEIGHT }} />
  return <Drawing artifact={loaded} isReplyRunning={isReplyRunning} />
}

export default InlineVisual
