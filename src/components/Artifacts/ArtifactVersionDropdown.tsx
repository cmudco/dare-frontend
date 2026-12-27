import React from 'react'
import { ChevronDown, History } from 'lucide-react'
import { cn } from '@/lib/utils'
import { openArtifact, selectVersions } from '@/redux/artifactSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

interface ArtifactVersionDropdownProps {
  artifact: Artifact
  className?: string
}

/** Shows which version is open and switches to another one. */
const ArtifactVersionDropdown: React.FC<ArtifactVersionDropdownProps> = ({
  artifact,
  className,
}) => {
  const dispatch = useAppDispatch()
  const versions = useAppSelector((state) =>
    selectVersions(state, artifact.groupId)
  )

  // Don't show dropdown if only one version
  if (versions.length <= 1) {
    return (
      <span className={cn('text-xs text-muted-foreground', className)}>
        v{artifact.version}
      </span>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          size='sm'
          className={cn(
            'h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground',
            className
          )}
        >
          <History className='h-3 w-3' />v{artifact.version}
          <ChevronDown className='h-3 w-3' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-[120px]'>
        {versions.map((version) => (
          <DropdownMenuItem
            key={version.id}
            onClick={() => dispatch(openArtifact(version))}
            className={cn(
              'flex items-center justify-between gap-2',
              version.id === artifact.id && 'bg-accent'
            )}
          >
            <span>Version {version.version}</span>
            {version.id === artifact.id && (
              <span className='text-xs text-muted-foreground'>Current</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ArtifactVersionDropdown
