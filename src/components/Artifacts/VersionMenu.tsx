import { ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  openArtifact,
  selectMadeInChat,
  selectVersions,
} from '@/redux/artifactSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import { traitsOf } from './kinds'

/** Says what is open, and leads to its other versions and the chat's other things. */
const VersionMenu = ({ artifact }: { artifact: Artifact }) => {
  const dispatch = useAppDispatch()
  const versions = useAppSelector((state) =>
    selectVersions(state, artifact.groupId)
  )
  const others = useAppSelector(selectMadeInChat).filter(
    ({ groupId }) => groupId !== artifact.groupId
  )
  const unsaved = useAppSelector((state) => state.artifact.unsaved)
  const text = `${traitsOf(artifact.kind).label}, version ${artifact.version}`

  if (versions.length === 1 && others.length === 0)
    return <p className='text-xs text-muted-foreground'>{text}</p>
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className='flex max-w-full items-center gap-1 rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'>
        <span className='truncate'>{text}</span>
        <ChevronDown className='size-3.5 shrink-0' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className='max-w-80'>
        <DropdownMenuRadioGroup value={String(artifact.id)}>
          {versions.map((version) => (
            <DropdownMenuRadioItem
              key={version.id}
              value={String(version.id)}
              onSelect={() => dispatch(openArtifact(version))}
            >
              Version {version.version}
              {version.id in unsaved && ', with unsaved changes'}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {others.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className='text-xs text-muted-foreground'>
              Also in this chat
            </DropdownMenuLabel>
          </>
        )}
        {others.map((other) => {
          const { icon: Icon } = traitsOf(other.kind)
          return (
            <DropdownMenuItem
              key={other.id}
              onSelect={() => dispatch(openArtifact(other))}
            >
              <Icon className='text-muted-foreground' />
              <span className='truncate'>{other.title}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default VersionMenu
