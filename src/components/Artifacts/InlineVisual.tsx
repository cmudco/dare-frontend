import { forwardRef, useEffect, useRef, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import { useAskForFix } from '@/hooks/useAskForFix'
import { useAppSelector } from '@/redux/hooks'
import type { Artifact, LoadedArtifact } from '@/redux/types/artifact'
import LockedFrame from './LockedFrame'
import Notice from './Notice'
import { useFrame } from './useFrame'
import VisualActions from './VisualActions'
import { watchView } from './watchView'

/** What most visuals take, so that the text below hardly moves. */
const USUAL_HEIGHT = 360
/** More than a screen, so that a drawing is there before its place is. */
const NEAR = '1000px'
/**
 * When a visual takes its real height, the words after it stay where they are:
 * then the browser holds on to them, and not to the visual.
 */
const KEEPS_WORDS = '[overflow-anchor:none]'

interface InlineVisualProps {
  artifact: Artifact
  /** The model may still put right what failed. */
  isReplyRunning: boolean
}

/** Its title is there from the start, for the browser's search and a screen reader. */
const Place = forwardRef<HTMLElement, { title: string }>(({ title }, ref) => (
  <figure ref={ref} aria-busy className={`not-prose mt-2 mb-6 ${KEEPS_WORDS}`}>
    <Skeleton className='p-4' style={{ height: USUAL_HEIGHT }}>
      <figcaption className='text-sm text-muted-foreground'>{title}</figcaption>
    </Skeleton>
  </figure>
))
Place.displayName = 'Place'

const Drawing = ({
  artifact,
  isReplyRunning,
}: InlineVisualProps & { artifact: LoadedArtifact }) => {
  const frame = useFrame('visual', artifact)
  const askForFix = useAskForFix(artifact, frame.error)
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
      className={`group/visual not-prose relative -mx-4 mt-2 mb-6 ${KEEPS_WORDS}`}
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

const StartedVisual = ({ artifact, isReplyRunning }: InlineVisualProps) => {
  const { loaded, hasFailed, retry } = useArtifactContent(artifact)
  if (hasFailed)
    return (
      <Notice
        text='This visual did not load.'
        onRetry={retry}
        className='my-3'
      />
    )
  if (!loaded) return <Place title={artifact.title} />
  return <Drawing artifact={loaded} isReplyRunning={isReplyRunning} />
}

/** A drawing in a reply, where it was made. It starts when it comes near. */
const InlineVisual = (props: InlineVisualProps) => {
  const place = useRef<HTMLElement>(null)
  // The model waits to hear whether one that was made just now works.
  const isAwaited = useAppSelector(({ artifact }) =>
    artifact.unreportedIds.includes(props.artifact.id)
  )
  const [isStarted, setIsStarted] = useState(isAwaited)

  useEffect(() => {
    if (isStarted || !place.current) return
    return watchView(
      place.current,
      (isNear) => isNear && setIsStarted(true),
      NEAR
    )
  }, [isStarted])

  if (isStarted) return <StartedVisual {...props} />
  return <Place ref={place} title={props.artifact.title} />
}

export default InlineVisual
