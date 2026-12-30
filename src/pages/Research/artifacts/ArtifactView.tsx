import PartBoundary from '@/components/Artifacts/PartBoundary'
import { kindOf } from './kinds'
import type { ViewProps } from './types'

interface ArtifactViewProps extends ViewProps {
  type: string
}

/** Shows what a research run made, in the way of its type. */
const ArtifactView = ({ type, artifact }: ArtifactViewProps) => {
  const { View } = kindOf(type)
  return (
    <PartBoundary>
      <View artifact={artifact} />
    </PartBoundary>
  )
}

export default ArtifactView
