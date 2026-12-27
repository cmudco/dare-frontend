import type { ArtifactSource, LoadedArtifact } from '@/redux/types/artifact'

export interface ViewerProps {
  artifact: ArtifactSource
}

/** A file that a version can be saved as. */
export interface Download {
  label: string
  extension: string
  /** The server makes it, for nobody but the owner. */
  isForOwner?: boolean
  make: (artifact: LoadedArtifact) => Promise<Blob>
}
