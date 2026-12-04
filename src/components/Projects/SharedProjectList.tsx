import { useState } from 'react'
import { Copy, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ProjectIcon from '@/components/Projects/ProjectIcon'
import { useProjectSharing } from '@/hooks/useProjectSharing'
import type { ProjectOffer } from '@/redux/types/project'
import { ProjectIconKey } from '@/utils/constants/project'
import { formatRelativeDate } from '@/utils/dateUtils'

interface SharedProjectListProps {
  offers: ProjectOffer[]
}

const SharedProjectList = ({ offers }: SharedProjectListProps) => {
  const { copy } = useProjectSharing()
  const [copyingId, setCopyingId] = useState<number | null>(null)

  const handleCopy = async (offer: ProjectOffer) => {
    setCopyingId(offer.projectId)
    await copy(offer.projectId)
    setCopyingId(null)
  }

  if (offers.length === 0) {
    return (
      <div className='flex flex-col items-center py-24 text-center'>
        <p className='text-base font-medium'>Nothing shared with you yet</p>
        <p className='mt-1 max-w-sm text-sm text-muted-foreground'>
          Projects shared with you or with everyone show up here. Make a copy to
          get your own version with its files, instructions and settings.
        </p>
      </div>
    )
  }

  return (
    <ul className='flex flex-col pt-2'>
      {offers.map((offer) => (
        <li
          key={offer.projectId}
          className='flex items-center gap-4 rounded-xl px-3 py-3'
        >
          <ProjectIcon icon={ProjectIconKey.FOLDER} tile />
          <span className='min-w-0 flex-1'>
            <span className='block truncate text-[15px] font-medium'>
              {offer.name}
            </span>
            <span className='block truncate text-xs text-muted-foreground'>
              {offer.isPublic ? 'Shared with everyone by' : 'Shared by'}{' '}
              {offer.ownerEmail} · {formatRelativeDate(offer.sharedAt)}
              {offer.description && ` · ${offer.description}`}
            </span>
            {offer.message && (
              <span className='mt-0.5 block truncate text-xs text-muted-foreground'>
                “{offer.message}”
              </span>
            )}
          </span>
          <Button
            variant='outline'
            size='sm'
            className='shrink-0 rounded-full'
            disabled={copyingId !== null}
            onClick={() => handleCopy(offer)}
          >
            {copyingId === offer.projectId ? (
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
