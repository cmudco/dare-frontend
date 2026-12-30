import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { fetchVisionModels, reprocessFile } from '@/redux/asyncThunks/file'
import { MyFile } from '@/redux/types/files'
import {
  DocumentProcessingMode,
  DocumentReprocessingAction,
  FileStatus,
} from '@/utils/constants/file'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import DocumentProcessingSelect from './DocumentProcessingSelect'
import VisionModelSelect from './VisionModelSelect'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { Label } from '@/components/ui/label'

interface Props {
  file: MyFile
  onClose: () => void
}

const runCopy = (file: MyFile) =>
  // A document dropped into a chat has no index yet: this run creates it.
  file.status === FileStatus.STORED
    ? {
        title: 'Index for search',
        description: `Index ${file.name} so chats can search it, not only read it in full.`,
        cost: 'Indexing generates embeddings.',
        action: 'Index document',
      }
    : {
        title: 'Reprocess document',
        description: `Use the stored original of ${file.name}. Its existing search index stays available until a replacement is ready.`,
        cost: 'Reprocessing generates embeddings again.',
        action: 'Reprocess document',
      }

export default function FileReprocessingDialog({ file, onClose }: Props) {
  const dispatch = useAppDispatch()
  const enableOcr = useFeatureFlag('enableOcr', true)
  const [mode, setMode] = useState(
    file.processingMode ?? DocumentProcessingMode.Advanced
  )
  const [modelIdentifier, setModelIdentifier] = useState('')
  const { visionModels, visionModelsError } = useAppSelector(
    (state) => state.files
  )
  useEffect(() => {
    dispatch(fetchVisionModels())
  }, [dispatch])
  const selectedIdentifier = modelIdentifier || visionModels?.selected || ''
  const hasModel = !!visionModels?.models.some(
    (model) => model.identifier === selectedIdentifier
  )
  const request = useAppSelector(
    (state) => state.files.reprocessingRequests[file.id]
  )
  const busy = request?.pending ?? false
  const copy = runCopy(file)
  const error = request?.error
  const submit = async (action: DocumentReprocessingAction) => {
    const result = await dispatch(
      reprocessFile({
        fileId: file.id,
        action,
        ...(enableOcr &&
        (action === DocumentReprocessingAction.RetryImages ||
          mode === DocumentProcessingMode.Advanced)
          ? { modelIdentifier: selectedIdentifier }
          : {}),
        ...(action === DocumentReprocessingAction.Reparse
          ? { processingMode: mode }
          : {}),
      })
    )
    if (reprocessFile.fulfilled.match(result)) onClose()
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className='max-h-[90vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <DocumentProcessingSelect
          legend='Processing mode'
          value={mode}
          onChange={setMode}
          disabled={busy}
        />
        {enableOcr &&
          (mode === DocumentProcessingMode.Advanced ||
            !!file.failedImageCount) && (
            <div className='space-y-2'>
              <Label htmlFor='reprocess-vision-model'>
                Vision model for this run
              </Label>
              <VisionModelSelect
                id='reprocess-vision-model'
                models={visionModels?.models ?? []}
                value={selectedIdentifier}
                onChange={setModelIdentifier}
                disabled={busy || !visionModels || !!visionModelsError}
              />
              <p className='text-xs text-muted-foreground'>
                Used for scanned pages and figure descriptions during Advanced
                reprocessing, or for failed image descriptions when retrying.
                Applies only to this run; your upload default stays unchanged.
              </p>
              {visionModelsError ? (
                <div role='alert' className='text-sm text-destructive'>
                  {visionModelsError}
                  <Button
                    variant='link'
                    disabled={busy}
                    onClick={() => dispatch(fetchVisionModels())}
                  >
                    Reload models
                  </Button>
                </div>
              ) : !visionModels ? (
                <p role='status' className='text-sm text-muted-foreground'>
                  Loading vision models…
                </p>
              ) : visionModels.models.length === 0 ? (
                <p role='status' className='text-sm text-muted-foreground'>
                  No vision models are available in your active wallet.
                </p>
              ) : null}
            </div>
          )}
        <p className='text-sm text-muted-foreground'>
          {copy.cost} Advanced may also use paid vision calls through your
          selected wallet. Scanned-page approval limits still apply.
        </p>
        {enableOcr && !!file.failedImageCount && (
          <div className='space-y-2 rounded-md border p-3'>
            <p className='text-sm'>
              {file.failedImageCount} image descriptions failed. Retry those
              images while preserving successful descriptions and the current
              processing mode.
            </p>
            <Button
              variant='outline'
              disabled={busy || !hasModel || !!visionModelsError}
              onClick={() => submit(DocumentReprocessingAction.RetryImages)}
            >
              Retry failed image descriptions
            </Button>
          </div>
        )}
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant='outline' disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={
              busy ||
              (enableOcr &&
                mode === DocumentProcessingMode.Advanced &&
                (!hasModel || !!visionModelsError))
            }
            onClick={() => submit(DocumentReprocessingAction.Reparse)}
          >
            {busy ? 'Starting…' : copy.action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
