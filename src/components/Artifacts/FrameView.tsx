import type { LoadedArtifact } from '@/redux/types/artifact'
import type { FrameKind } from './frameProtocol'
import { KINDS } from './kinds'
import LockedFrame from './LockedFrame'
import { useFrame } from './useFrame'

interface FrameViewProps {
  kind: FrameKind
  artifact: LoadedArtifact
}

/** A page, slides or a document, as large as its panel. */
const FrameView = ({ kind, artifact }: FrameViewProps) => {
  const frame = useFrame(kind, artifact)
  if (frame.error)
    return (
      <p role='alert' className='p-6 text-sm text-destructive'>
        This {KINDS[artifact.kind].label.toLowerCase()} did not work.
      </p>
    )
  return <LockedFrame frame={frame} title={artifact.title} height='100%' />
}

export default FrameView
