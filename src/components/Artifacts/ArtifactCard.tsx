import { ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtifactContent } from '@/hooks/useArtifactContent'
import { openArtifact } from '@/redux/artifactSlice'
import { useAppDispatch } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import { ArtifactKind } from '@/utils/constants/artifact'
import { KINDS } from './kinds'
import PdfInlinePreview from './renderers/PdfInlinePreview'

interface ArtifactCardProps {
  artifact: Artifact
}

/** The first page, in a fixed height so that the chat never shifts. */
const PdfPreview = ({ artifact }: ArtifactCardProps) => {
  const { loaded, hasFailed } = useArtifactContent(artifact)
  return (
    <span className='mt-3 flex h-64 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted'>
      {loaded && <PdfInlinePreview artifact={loaded} />}
      {hasFailed && (
        <span className='text-xs text-muted-foreground'>
          Preview unavailable
        </span>
      )}
      {!loaded && !hasFailed && (
        <Skeleton className='h-full w-full rounded-none' />
      )}
    </span>
  )
}

/** Something made in a reply; a click opens it beside the chat. */
const ArtifactCard = ({ artifact }: ArtifactCardProps) => {
  const dispatch = useAppDispatch()
  const { label, icon: Icon } = KINDS[artifact.kind]

  return (
    <button
      type='button'
      onClick={() => dispatch(openArtifact(artifact))}
      className='not-prose my-3 block w-full max-w-md cursor-pointer rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-ring hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
    >
      <span className='flex items-center gap-3'>
        <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
          <Icon className='h-5 w-5' />
        </span>
        <span className='min-w-0 flex-1'>
          <span className='block truncate font-medium text-foreground'>
            {artifact.title}
          </span>
          <span className='mt-0.5 block text-xs text-muted-foreground'>
            {label} · v{artifact.version}
          </span>
        </span>
        <ChevronRight className='h-4 w-4 shrink-0 text-muted-foreground' />
      </span>
      {artifact.kind === ArtifactKind.PDF && <PdfPreview artifact={artifact} />}
    </button>
  )
}

export default ArtifactCard
