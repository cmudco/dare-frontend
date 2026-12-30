import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { fileName, triggerBrowserDownload } from '@/utils/download'
import ActionButton from './ActionButton'
import Notice from './Notice'

interface PdfViewProps {
  artifact: LoadedArtifact
  /** Where the panel has its buttons. */
  actions: HTMLElement
}

/** A PDF in the browser's own viewer. Its content is the file as a data: address. */
const PdfView = ({ artifact, actions }: PdfViewProps) => {
  const { title, content } = artifact
  const [pdf, setPdf] = useState<{ file: Blob; url: string } | null>(null)
  const [hasFailed, setHasFailed] = useState(false)

  // Safari does not reliably show a data: address in a frame, but a blob: one.
  useEffect(() => {
    let isClosed = false
    let url = ''
    const open = async () => {
      const bytes = await (await fetch(content)).arrayBuffer()
      if (isClosed) return
      const file = new Blob([bytes], { type: 'application/pdf' })
      url = URL.createObjectURL(file)
      setPdf({ file, url })
    }
    open().catch(() => setHasFailed(true))
    return () => {
      isClosed = true
      URL.revokeObjectURL(url)
    }
  }, [content])

  if (hasFailed)
    return (
      <Notice
        text='This PDF is damaged and does not open.'
        className='h-full justify-center p-6'
      />
    )
  if (!pdf) return <Skeleton className='m-4 h-64' />
  return (
    <>
      <iframe
        // Without the viewer's own bars, as wide as the panel. Safari ignores this.
        src={`${pdf.url}#toolbar=0&navpanes=0&view=FitH`}
        title={title}
        className='h-full w-full rounded-lg border border-border bg-white'
      />
      {createPortal(
        <ActionButton
          icon={Download}
          label='Download'
          onClick={() =>
            triggerBrowserDownload(pdf.file, fileName(title, 'pdf'))
          }
        />,
        actions
      )}
    </>
  )
}

export default PdfView
