import { useState } from 'react'
import { AppWindow, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useQuickMessage } from '@/hooks/useQuickMessage'
import { ArtifactKind } from '@/utils/constants/artifact'
import { triggerBrowserDownload } from '@/utils/download'
import { toast } from '@/utils/toast'
import { sanitizeDownloadTitle } from './download/fileDownload'

interface VisualActionsProps {
  title: string
  takePicture: () => Promise<Blob | null>
  /** Someone who only reads the chat cannot ask for a page. */
  canAsk: boolean
}

/** Quiet buttons over a visual; a finger cannot hover, so there they stay. */
const VisualActions = ({ title, takePicture, canAsk }: VisualActionsProps) => {
  const { send, canSend } = useQuickMessage()
  const [isSaving, setIsSaving] = useState(false)

  const saveImage = async () => {
    setIsSaving(true)
    const picture = await takePicture()
    setIsSaving(false)
    if (picture)
      triggerBrowserDownload(picture, `${sanitizeDownloadTitle(title)}.png`)
    else toast.error("Couldn't make an image of this visual.")
  }

  return (
    <div className='absolute top-2 right-2 flex justify-end gap-1 opacity-0 transition-opacity group-focus-within/visual:opacity-100 group-hover/visual:opacity-100 motion-reduce:transition-none pointer-coarse:static pointer-coarse:px-4 pointer-coarse:opacity-100'>
      {canAsk && (
        <Button
          variant='outline'
          size='sm'
          className='h-8 bg-card text-xs'
          disabled={!canSend}
          onClick={() => send(`Make "${title}" a page.`, ArtifactKind.PAGE)}
        >
          <AppWindow />
          Make it a page
        </Button>
      )}
      <Button
        variant='outline'
        size='sm'
        className='h-8 bg-card text-xs'
        disabled={isSaving}
        onClick={saveImage}
      >
        <Download />
        Image
      </Button>
    </div>
  )
}

export default VisualActions
