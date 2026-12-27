import { useState } from 'react'
import { Download as DownloadIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { selectIsVisitor } from '@/redux/conversationSlice'
import { useAppSelector } from '@/redux/hooks'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { fileName, triggerBrowserDownload } from '@/utils/download'
import { toast } from '@/utils/toast'
import ActionButton from './ActionButton'
import { traitsOf } from './kinds'
import type { Download } from './legacy/types'

const asSource = (extension: string): Download => ({
  label: 'Source',
  extension,
  make: async ({ content }) => new Blob([content], { type: 'text/plain' }),
})

const downloadsOf = ({ kind, language }: LoadedArtifact) => {
  const { downloads = [], source } = traitsOf(kind)
  return source ? [...downloads, asSource(source(language))] : downloads
}

/** Saves a kind without a frame as one of the files that it can be. */
const DownloadMenu = ({ artifact }: { artifact: LoadedArtifact }) => {
  const [isMaking, setIsMaking] = useState(false)
  const isVisitor = useAppSelector(selectIsVisitor)
  const downloads = downloadsOf(artifact).filter(
    ({ isForOwner }) => !isForOwner || !isVisitor
  )

  const save = async ({ label, extension, make }: Download) => {
    setIsMaking(true)
    try {
      const file = await make(artifact)
      triggerBrowserDownload(file, fileName(artifact.title, extension))
    } catch (error) {
      console.error(error)
      toast.error(`Couldn't make the ${label} file. Please try again.`)
    }
    setIsMaking(false)
  }

  if (downloads.length === 0) return null
  if (downloads.length === 1)
    return (
      <ActionButton
        icon={DownloadIcon}
        label='Download'
        disabled={isMaking}
        onClick={() => save(downloads[0])}
      />
    )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ActionButton
          icon={DownloadIcon}
          label='Download'
          disabled={isMaking}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        {downloads.map((download) => (
          <DropdownMenuItem
            key={download.extension}
            onSelect={() => save(download)}
          >
            {download.label} (.{download.extension})
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default DownloadMenu
