import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog'
import { Button } from '../ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { FileText, AlertCircle, Download, ExternalLink } from 'lucide-react'
import { fetchFileBlobAPI } from '@/api/files'
import { FileStatus } from '@/utils/constants/file'
import { getErrorMessage } from '@/utils/errorHandler'
import FileStructurePanel from './FileStructurePanel'
import FileProcessingJourneyPanel from './FileProcessingJourneyPanel'
import FileMapPanel from './FileMapPanel'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { fetchFileViewerCapabilities } from '@/redux/asyncThunks/file'
import { isSpreadsheetFile } from '@/utils/spreadsheet/protocol'
import SpreadsheetPreview from './SpreadsheetPreview'

// A blob URL runs with this page's origin, so only types that cannot run
// script keep their own type; HTML, SVG and the like are shown as text.
const PASSIVE_BLOB_TYPES = new Set([
  'application/pdf',
  'application/json',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/bmp',
  'text/plain',
  'text/csv',
  'text/markdown',
])

const toPassiveBlob = (blob: Blob): Blob => {
  const type = blob.type.split(';')[0].trim().toLowerCase()
  if (
    PASSIVE_BLOB_TYPES.has(type) ||
    type.startsWith('audio/') ||
    type.startsWith('video/')
  ) {
    return blob
  }
  return new Blob([blob], {
    type: /html|xml|svg|javascript|^text\//.test(type)
      ? 'text/plain'
      : 'application/octet-stream',
  })
}

interface FileViewerModalProps {
  isOpen: boolean
  onClose: () => void
  fileId: number | null
  fileName: string
  fileType?: string
  fileStatus?: FileStatus
}

type Preview =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; blob: Blob; url: string }

// Closing or switching files must discard the previous preview, tab and page.
const FileViewerModal = (props: FileViewerModalProps) =>
  props.isOpen && props.fileId !== null ? (
    <FileViewerSession key={props.fileId} {...props} fileId={props.fileId} />
  ) : null

const FileViewerSession = ({
  onClose,
  fileId,
  fileName,
  fileType,
  fileStatus,
}: FileViewerModalProps & { fileId: number }) => {
  const dispatch = useAppDispatch()
  const capabilities = useAppSelector(
    (state) => state.files.viewerCapabilities[fileId]
  )
  const [attempt, setAttempt] = useState(0)
  const [preview, setPreview] = useState<Preview>({ state: 'loading' })
  const [tab, setTab] = useState('document')
  const [page, setPage] = useState<number | null>(null)
  const blobUrl = preview.state === 'ready' ? preview.url : null
  const blob = preview.state === 'ready' ? preview.blob : null

  useEffect(() => {
    const request = dispatch(fetchFileViewerCapabilities(fileId))
    return () => request.abort()
  }, [dispatch, fileId, fileStatus])

  useEffect(() => {
    setPreview({ state: 'loading' })
    if (
      fileStatus === FileStatus.PROCESSING ||
      fileStatus === FileStatus.FAILED
    )
      return

    let disposed = false
    let url: string | undefined
    const load = async () => {
      try {
        const result = await fetchFileBlobAPI(fileId)
        if (disposed) return
        const blob = toPassiveBlob(result.blob)
        url = URL.createObjectURL(blob)
        setPreview({ state: 'ready', blob, url })
      } catch (error) {
        if (!disposed)
          setPreview({ state: 'error', message: getErrorMessage(error) })
      }
    }
    void load()

    return () => {
      disposed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [fileId, fileStatus, attempt])

  /**
   * Show a page of the document from the Structure tab.
   *
   * The page is carried as a `#page=` fragment on the blob URL, which the
   * browser's built-in PDF viewer honours. Keying the iframe on it forces a
   * remount, since changing only the fragment would not reload the frame.
   */
  const openPage = (pageNo: number) => {
    setPage(pageNo)
    setTab('document')
  }

  const handleIframeError = () => {
    setPreview({ state: 'error', message: 'This file could not be displayed.' })
  }

  const openInNewTab = () => {
    if (blobUrl) {
      window.open(blobUrl, '_blank')
    }
  }

  const downloadFile = () => {
    if (blobUrl) {
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  const renderFileViewer = () => {
    if (!blobUrl) return null

    // Browsers download spreadsheets instead of rendering them.
    if (blob && isSpreadsheetFile(fileName)) {
      return <SpreadsheetPreview blob={blob} onDownload={downloadFile} />
    }

    return (
      <div className='flex h-full flex-col gap-2'>
        {/* Action buttons sit above the frame so they never cover its text. */}
        <div className='flex justify-end gap-2'>
          <Button variant='outline' size='sm' onClick={openInNewTab}>
            <ExternalLink className='mr-2 h-4 w-4' />
            Open in New Tab
          </Button>
          <Button variant='outline' size='sm' onClick={downloadFile}>
            <Download className='mr-2 h-4 w-4' />
            Download
          </Button>
        </div>

        {/* File viewer */}
        <iframe
          key={page ?? 'all'}
          src={page ? `${blobUrl}#page=${page}` : blobUrl}
          // Chrome refuses to render PDFs in a sandboxed frame.
          sandbox={blob?.type === 'application/pdf' ? undefined : ''}
          className='w-full flex-1 rounded-md border-0'
          title={fileName}
          onError={handleIframeError}
          style={{ minHeight: '600px' }}
        />
      </div>
    )
  }

  const renderContent = () => {
    if (
      fileStatus === FileStatus.PROCESSING ||
      fileStatus === FileStatus.FAILED
    ) {
      return (
        <p role='status' className='py-12 text-center text-muted-foreground'>
          {fileStatus === FileStatus.PROCESSING
            ? 'This file is processing. The preview will open when it is ready.'
            : 'Processing failed. Check Metadata for details.'}
        </p>
      )
    }

    if (preview.state === 'loading') {
      return (
        <div role='status' className='flex items-center justify-center py-12'>
          <div className='h-8 w-8 animate-spin rounded-full border-b-2 border-primary'></div>
          <span className='ml-3 text-muted-foreground'>Loading file...</span>
        </div>
      )
    }

    if (preview.state === 'error') {
      return (
        <div className='flex flex-col items-center justify-center space-y-4 py-12'>
          <AlertCircle className='h-12 w-12 text-destructive' />
          <div role='alert' className='text-center'>
            <p className='font-medium text-destructive'>Error loading file</p>
            <p className='mb-4 text-sm text-muted-foreground'>
              {preview.message}
            </p>
          </div>
          <Button
            variant='outline'
            size='sm'
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try Again
          </Button>
        </div>
      )
    }

    return renderFileViewer()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className='max-h-[90vh] max-w-6xl overflow-hidden'>
        <DialogHeader className='flex flex-row items-center justify-between'>
          <DialogTitle className='truncate pr-4 text-lg font-semibold'>
            <div className='flex items-center space-x-2'>
              <FileText className='h-5 w-5' />
              <span>{fileName || 'File Viewer'}</span>
              {fileType && (
                <span className='rounded-sm bg-muted px-2 py-1 text-sm text-muted-foreground'>
                  {fileType.toUpperCase()}
                </span>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs
          value={
            (tab === 'structure' && !capabilities?.structure) ||
            (tab === 'map' && !capabilities?.map)
              ? 'document'
              : tab
          }
          onValueChange={setTab}
          className='flex h-[70vh] flex-1 flex-col'
        >
          <TabsList className='self-start'>
            <TabsTrigger value='document'>Document</TabsTrigger>
            {capabilities?.structure && (
              <TabsTrigger value='structure'>Structure</TabsTrigger>
            )}
            {capabilities?.map && <TabsTrigger value='map'>Map</TabsTrigger>}
            <TabsTrigger value='metadata'>Metadata</TabsTrigger>
          </TabsList>

          <TabsContent
            value='document'
            className='mt-3 flex-1 overflow-hidden data-[state=inactive]:hidden'
          >
            {renderContent()}
          </TabsContent>

          {capabilities?.structure && (
            <TabsContent
              value='structure'
              className='mt-3 flex-1 overflow-y-auto data-[state=inactive]:hidden'
            >
              <FileStructurePanel fileId={fileId} onOpenPage={openPage} />
            </TabsContent>
          )}

          {capabilities?.map && (
            <TabsContent
              value='map'
              className='mt-3 flex-1 overflow-hidden data-[state=inactive]:hidden'
            >
              <FileMapPanel fileId={fileId} onOpenPage={openPage} />
            </TabsContent>
          )}

          <TabsContent
            value='metadata'
            className='mt-3 flex-1 overflow-y-auto data-[state=inactive]:hidden'
          >
            <FileProcessingJourneyPanel fileId={fileId} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

export default FileViewerModal
