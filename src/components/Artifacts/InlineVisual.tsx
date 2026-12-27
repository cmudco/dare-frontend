import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import { useQuickMessage } from '@/hooks/useQuickMessage'
import { useAppSelector } from '@/redux/hooks'
import type { Artifact, LoadedArtifact } from '@/redux/types/artifact'
import { ArtifactKind } from '@/utils/constants/artifact'
import LockedFrame from './LockedFrame'
import { useFrame } from './useFrame'
import VisualActions from './VisualActions'

/** What most visuals take, so that the text below hardly moves. */
const USUAL_HEIGHT = 360

interface InlineVisualProps {
  artifact: Artifact
  /** The model may still put right what failed. */
  isReplyRunning: boolean
}

interface FailureProps {
  text: string
  onRetry?: () => void
}

const Failure = ({ text, onRetry }: FailureProps) => (
  <div className='not-prose my-3 flex items-center gap-3 text-sm text-muted-foreground'>
    {text}
    {onRetry && (
      <Button variant='outline' size='sm' className='h-7' onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
)

const Drawing = ({
  artifact,
  isReplyRunning,
}: InlineVisualProps & { artifact: LoadedArtifact }) => {
  const frame = useFrame('visual', artifact)
  const { send, canSend } = useQuickMessage()
  const isOwner = useAppSelector(
    (state) => state.conversation.activeConversation?.isOwner !== false
  )
  const { title } = artifact

  const askAgain = () =>
    send(`"${title}" did not draw. Please fix it.`, ArtifactKind.VISUAL)

  if (frame.error && !isReplyRunning) {
    return (
      <Failure
        text='This visual did not work.'
        onRetry={isOwner && canSend ? askAgain : undefined}
      />
    )
  }
  const isDrawn = frame.hasReported && !frame.error
  return (
    <figure
      aria-label={title}
      aria-busy={!isDrawn}
      // The frame has a margin of its own; its words line up with the text.
      className='group/visual not-prose relative -mx-4 my-2'
    >
      <LockedFrame
        frame={frame}
        title={title}
        height={isDrawn && frame.height ? frame.height : USUAL_HEIGHT}
      />
      {isDrawn ? (
        <VisualActions
          title={title}
          takePicture={frame.takePicture}
          canAsk={isOwner}
        />
      ) : (
        <Skeleton className='absolute inset-x-4 inset-y-0' />
      )}
    </figure>
  )
}

/** A drawing in a reply, where it was made. */
const InlineVisual = ({ artifact, isReplyRunning }: InlineVisualProps) => {
  const { loaded, hasFailed, retry } = useArtifactContent(artifact)
  if (hasFailed)
    return <Failure text='This visual did not load.' onRetry={retry} />
  if (!loaded)
    return <Skeleton className='my-3' style={{ height: USUAL_HEIGHT }} />
  return <Drawing artifact={loaded} isReplyRunning={isReplyRunning} />
}

export default InlineVisual
