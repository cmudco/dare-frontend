import { useEffect, useState } from 'react'
import { fetchArtifactContent } from '@/redux/asyncThunks/artifact'
import { useAppDispatch } from '@/redux/hooks'
import type { Artifact, LoadedArtifact } from '@/redux/types/artifact'

const isLoaded = (artifact: Artifact): artifact is LoadedArtifact =>
  artifact.content !== null

/** Gets the content of a version that a list sent without it, once it is shown. */
export const useArtifactContent = (artifact: Artifact) => {
  const dispatch = useAppDispatch()
  const [failedId, setFailedId] = useState<number | null>(null)
  const loaded = isLoaded(artifact) ? artifact : null
  const hasFailed = !loaded && failedId === artifact.id
  const isMissing = !loaded && !hasFailed

  useEffect(() => {
    if (!isMissing) return
    void dispatch(fetchArtifactContent(artifact)).then((result) => {
      if (fetchArtifactContent.rejected.match(result)) setFailedId(artifact.id)
    })
  }, [artifact, dispatch, isMissing])

  return { loaded, hasFailed, retry: () => setFailedId(null) }
}
