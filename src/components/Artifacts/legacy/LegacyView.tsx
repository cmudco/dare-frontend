import type { ArtifactSource } from '@/redux/types/artifact'
import { traitsOf } from '../kinds'
import PartBoundary from '../PartBoundary'

/** Shows something in the way of its kind, as before the locked frame. */
const LegacyView = ({ artifact }: { artifact: ArtifactSource }) => {
  const { Viewer } = traitsOf(artifact.kind)
  return <PartBoundary>{Viewer && <Viewer artifact={artifact} />}</PartBoundary>
}

export default LegacyView
