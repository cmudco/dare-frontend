import { useLayoutEffect } from 'react'
import { retainListedSelection } from '@/redux/fileSlice'
import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { SourceLocation } from '@/redux/types/files'
import { useSourceFiles } from '@/hooks/useSourceFiles'
import FolderActionsMenu from './FolderActionsMenu'
import SourceList from './SourceList'

type ListLocation = Extract<
  SourceLocation,
  { kind: 'all' | 'tagged' | 'unfiled' | 'attention' | 'folder' }
>

const TITLES: Record<Exclude<ListLocation['kind'], 'folder'>, string> = {
  all: 'All sources',
  tagged: 'Tagged files',
  unfiled: 'Unfiled',
  attention: 'Needs attention',
}

const EMPTY_MESSAGES: Record<ListLocation['kind'], string> = {
  all: 'No sources match these filters.',
  tagged: 'No tagged files match this view.',
  unfiled: 'Every file is in a folder.',
  attention: 'Nothing needs your attention.',
  folder: 'This folder is empty. Select files elsewhere and add them here.',
}

interface SourcesListViewProps {
  location: ListLocation
  goTo: (location: SourceLocation) => void
}

const SourcesListView = ({ location, goTo }: SourcesListViewProps) => {
  const dispatch = useAppDispatch()
  const files = useSourceFiles(location)
  const folder = useAppSelector((state) =>
    location.kind === 'folder'
      ? state.files.folders.find((f) => f.id === location.folderId)
      : undefined
  )
  const loading = useAppSelector((state) => state.files.loading)

  const hasSelection = useAppSelector(
    (state) => state.files.selectedItems.length > 0
  )

  // Removing a final tag hides the row but must keep selections on other pages.
  useLayoutEffect(() => {
    if (location.kind === 'tagged' && hasSelection) {
      dispatch(retainListedSelection(files.map((file) => file.id)))
    }
  }, [dispatch, files, hasSelection, location.kind])

  if (location.kind === 'folder' && !folder && !loading) {
    return (
      <div className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border p-10 text-center'>
        <p className='text-sm text-muted-foreground'>
          This folder no longer exists.
        </p>
        <Button
          variant='outline'
          size='sm'
          onClick={() => goTo({ kind: 'home' })}
        >
          Back to Sources
        </Button>
      </div>
    )
  }

  const title =
    location.kind === 'folder'
      ? (folder?.name ?? 'Folder')
      : TITLES[location.kind]

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex items-center gap-1 text-sm'>
        <button
          type='button'
          onClick={() => goTo({ kind: 'home' })}
          className='rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
        >
          Sources
        </button>
        <ChevronRight className='h-4 w-4 text-muted-foreground' />
        <h2 className='font-medium'>{title}</h2>
        {folder && (
          <FolderActionsMenu
            folder={folder}
            onDeleted={() => goTo({ kind: 'home' })}
          />
        )}
      </div>
      <SourceList
        // A new location starts from the first page.
        key={location.kind === 'folder' ? location.folderId : location.kind}
        files={files}
        folderId={folder?.id}
        emptyState={
          <p className='rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground'>
            {EMPTY_MESSAGES[location.kind]}
          </p>
        }
      />
    </div>
  )
}

export default SourcesListView
