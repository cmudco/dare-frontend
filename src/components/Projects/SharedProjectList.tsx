import { useState } from 'react'
import { Copy, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ProjectIcon from '@/components/Projects/ProjectIcon'
import { useProjectSharing } from '@/hooks/useProjectSharing'
import type { SharedItem } from '@/redux/types/sharing'
import { ProjectIconKey } from '@/utils/constants/project'
import { formatRelativeDate } from '@/utils/dateUtils'

interface SharedProjectListProps {
  shares: SharedItem[]
}

const SharedProjectList = ({ shares }: SharedProjectListProps) => {
  const { copy } = useProjectSharing()
  const [copyingId, setCopyingId] = useState<number | null>(null)

  const handleCopy = async (share: SharedItem) => {
    setCopyingId(share.id)
    await copy(Number(share.objectId))
    setCopyingId(null)
  }

  if (shares.length === 0) {
    return (
      <div className='flex flex-col items-center py-24 text-center'>
        <p className='text-base font-medium'>Nothing shared with you yet</p>
        <p className='mt-1 max-w-sm text-sm text-muted-foreground'>
          When someone shares a project, it shows up here. Make a copy to get
          your own version with its files, instructions and settings.
        </p>
      </div>
    )
  }

  return (
    <ul className='flex flex-col pt-2'>
      {shares.map((share) => (
        <li
          key={share.id}
          className='flex items-center gap-4 rounded-xl px-3 py-3'
        >
          <ProjectIcon icon={ProjectIconKey.FOLDER} tile />
          <span className='min-w-0 flex-1'>
            <span className='block truncate text-[15px] font-medium'>
              {share.entityTitle}
            </span>
            <span className='block truncate text-xs text-muted-foreground'>
              Shared by {share.sharedByEmail} ·{' '}
              {formatRelativeDate(share.createdAt)}
              {share.entityDescription && ` · ${share.entityDescription}`}
            </span>
            {share.message && (
              <span className='mt-0.5 block truncate text-xs text-muted-foreground'>
                “{share.message}”
              </span>
            )}
          </span>
          <Button
            variant='outline'
            size='sm'
            className='shrink-0 rounded-full'
            disabled={copyingId !== null}
            onClick={() => handleCopy(share)}
          >
            {copyingId === share.id ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Copy className='h-4 w-4' />
            )}
            Make a copy
          </Button>
        </li>
      ))}
    </ul>
  )
}

export default SharedProjectList
