import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import {
  resetSelectedTags,
  closeModal,
  updateTagChange,
  updateRemoveTag,
  setError,
} from '../../redux/fileSlice'
import {
  fetchVisionModels,
  getFiles,
  updateVisionModel,
  uploadNewFile,
} from '../../redux/asyncThunks/file'
import VisionModelSelect from './VisionModelSelect'
import { askAboutMessage } from '@/redux/asyncThunks/askDare'
import UploadFailureNotice, { type UploadFailure } from './UploadFailureNotice'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import DocumentProcessingSelect from './DocumentProcessingSelect'
import { toast } from '@/utils/toast'
import { addTag, getTags } from '../../redux/asyncThunks/tag'
import { CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/solid'
import { Settings, Info } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../ui/select'
import { Badge } from '../ui/badge'
import {
  countFiles,
  getTagColor,
  isAllowedFileType,
  notUploadedMessage,
} from '@/utils/files'
import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_TYPES_LABEL,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_MB,
  DocumentProcessingMode,
} from '@/utils/constants/file'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { fetchChunkSettings } from '@/redux/asyncThunks/user'
import { ChunkSettingsForm } from '@/components/Auth/ChunkSettingsForm'

const FileUploadModal: React.FC = () => {
  const [processingMode, setProcessingMode] = useState<DocumentProcessingMode>(
    DocumentProcessingMode.Advanced
  )
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [fileErrors, setFileErrors] = useState<string[]>([])
  const [failure, setFailure] = useState<UploadFailure | null>(null)
  const [newTag, setNewTag] = useState<string>('')
  const [isChunkPopoverOpen, setIsChunkPopoverOpen] = useState(false)
  const dispatch = useDispatch<AppDispatch>()
  const enableOcr = useFeatureFlag('enableOcr', true)

  const {
    selectedTags,
    isModalOpen,
    loading,
    error,
    visionModels,
    visionModelsError,
  } = useSelector((state: RootState) => state.files)

  useEffect(() => {
    dispatch(getTags())
  }, [dispatch])

  useEffect(() => {
    if (isModalOpen) {
      dispatch(fetchChunkSettings())
      dispatch(fetchVisionModels())
    }
  }, [dispatch, isModalOpen])

  const handleVisionModelChange = async (identifier: string) => {
    const result = await dispatch(updateVisionModel(identifier))
    if (updateVisionModel.fulfilled.match(result)) {
      toast.success('Vision model saved.')
    } else {
      toast.error(
        (result.payload as string) || 'Could not save the vision model'
      )
    }
  }
  const { tags } = useSelector((state: RootState) => state.tags)
  const { chunkSettings } = useSelector((state: RootState) => state.user)

  const handleUploadClick = async () => {
    if (selectedFiles.length > 0) {
      const result = await dispatch(
        uploadNewFile({
          files: selectedFiles,
          tags: selectedTags,
          processingMode,
        })
      )
      // Rejected only when the session ended, which leaves this page too.
      if (!uploadNewFile.fulfilled.match(result)) return
      const { uploaded, failedPositions, failureReason } = result.payload
      if (failedPositions.length > 0) {
        const files = failedPositions.map((position) => selectedFiles[position])
        setSelectedFiles(files)
        setFailure({
          files,
          uploadedCount: uploaded.length,
          reason: failureReason,
        })
        toast.error(notUploadedMessage(files.length, selectedFiles.length))
        dispatch(getFiles())
        return
      }
      setFailure(null)
      dispatch(resetSelectedTags())
      dispatch(closeModal())
      dispatch(getFiles())
      setSelectedFiles([])
      setFileErrors([])
      dispatch(setError(''))
    } else {
      dispatch(setError('No valid files selected'))
    }
  }

  const handleFileSelection = (files: FileList | null) => {
    setFailure(null)
    if (files && files.length > 0) {
      if (error) {
        dispatch(setError(''))
      }

      const validFiles: File[] = []
      const errors: string[] = []

      for (const file of Array.from(files)) {
        if (file.size === 0) {
          errors.push(`File "${file.name}" is empty and has been discarded.`)
          continue
        }
        if (file.size > MAX_FILE_SIZE) {
          errors.push(
            `File "${file.name}" exceeds ${MAX_FILE_SIZE_MB} MB and has been discarded.`
          )
          continue
        }
        if (!isAllowedFileType(file)) {
          errors.push(
            `“${file.name}” is not a supported type and was left out. Supported types: ${ALLOWED_TYPES_LABEL}.`
          )
          continue
        }
        validFiles.push(file)
      }

      setSelectedFiles(validFiles)
      setFileErrors(errors)
    } else {
      setSelectedFiles([])
      setFileErrors([])
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelection(event.target.files)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    handleFileSelection(event.dataTransfer.files)
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  const handleCreateTag = () => {
    if (newTag.trim() !== '') {
      dispatch(addTag(newTag))
      setNewTag('')
    }
  }

  const close = () => {
    setSelectedFiles([])
    setFileErrors([])
    setFailure(null)
    setIsChunkPopoverOpen(false)
    dispatch(closeModal())
  }

  return (
    <Dialog
      open={isModalOpen}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className='mx-auto max-h-[90vh] w-[90vw] max-w-md overflow-y-auto rounded-lg bg-card p-6 shadow-lg'>
        {/* Header */}
        <DialogHeader>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <DialogTitle className='text-lg font-semibold text-foreground'>
                File Upload
              </DialogTitle>
              <DialogDescription className='text-sm text-muted-foreground'>
                Upload multiple files and add tags to categorize them.
              </DialogDescription>
            </div>
            <Popover
              open={isChunkPopoverOpen}
              onOpenChange={(open) => {
                setIsChunkPopoverOpen(open)
              }}
            >
              <PopoverTrigger asChild>
                <Button
                  variant='ghost'
                  size='icon'
                  className='text-muted-foreground hover:text-foreground'
                  aria-label='Adjust chunk settings'
                >
                  <Settings className='h-5 w-5' />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align='end'
                className='w-80 space-y-4'
                sideOffset={8}
                onOpenAutoFocus={(event) => event.preventDefault()}
                onCloseAutoFocus={(event) => event.preventDefault()}
              >
                <div>
                  <h3 className='text-sm font-semibold text-foreground'>
                    Chunk settings
                  </h3>
                  <p className='mt-1 text-xs text-muted-foreground'>
                    Control how your documents are split into chunks for
                    retrieval.
                  </p>
                </div>
                <ChunkSettingsForm
                  onSuccess={() => setIsChunkPopoverOpen(false)}
                />
              </PopoverContent>
            </Popover>
          </div>
        </DialogHeader>

        <div className='space-y-4'>
          <div className='x-2 flex flex-col gap-2'>
            <Select
              onValueChange={(value) =>
                dispatch(updateTagChange(parseInt(value)))
              }
            >
              <SelectTrigger className='w-full bg-background'>
                <SelectValue placeholder='Add Tags' />
              </SelectTrigger>
              <SelectContent className='bg-background'>
                {Array.isArray(tags) && tags.length > 0 ? (
                  tags.map((tag) => (
                    <SelectItem
                      key={tag.id}
                      value={String(tag.id)}
                      className='hover:bg-accent'
                    >
                      {tag.label}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem
                    value='no-tags'
                    disabled
                    className='text-muted-foreground'
                  >
                    No tags available
                  </SelectItem>
                )}
              </SelectContent>
            </Select>

            <div className='flex flex-wrap gap-3'>
              {selectedTags.map((tagId) => {
                const tag = tags.find((t) => t.id === tagId)
                if (!tag) return null
                const colorVariant = getTagColor(tag.label)
                return (
                  <Badge
                    key={tagId}
                    variant={colorVariant}
                    selected={true}
                    className='flex items-center px-2 py-1 text-sm'
                  >
                    {tag.label}
                    <button
                      className='ml-1.5 flex items-center justify-center rounded-full p-0.5 hover:bg-white/20'
                      onClick={() => dispatch(updateRemoveTag(tagId))}
                      aria-label='Remove tag'
                    >
                      <XMarkIcon className='h-3 w-3' />
                    </button>
                  </Badge>
                )
              })}
            </div>

            <div className='flex gap-2'>
              <Input
                placeholder='New Tag'
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newTag.trim() !== '') {
                    handleCreateTag()
                  }
                }}
              />
              <Button size='sm' onClick={handleCreateTag}>
                Create Tag
              </Button>
            </div>
          </div>

          <div className='space-y-2'>
            <DocumentProcessingSelect
              legend='Upload processing'
              value={processingMode}
              onChange={setProcessingMode}
            />
            <p className='text-xs text-muted-foreground'>
              Applies to documents only.
            </p>
          </div>

          <div
            className={`border-2 border-dashed ${
              error
                ? 'border-destructive/50 bg-destructive/10'
                : 'border-border bg-muted hover:bg-accent'
            } cursor-pointer rounded-lg p-4 text-center transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none`}
            role='button'
            tabIndex={0}
            aria-label='Choose files to upload'
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                document.getElementById('fileInput')?.click()
              }
            }}
            onClick={() => document.getElementById('fileInput')?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            {selectedFiles.length > 0 && !error ? (
              <div className='flex flex-col items-center justify-center space-y-2'>
                <CheckCircleIcon className='h-6 w-6 text-green-600 dark:text-green-400' />
                <span className='text-sm font-medium text-green-700 dark:text-green-300'>
                  {selectedFiles.length} file(s) ready to upload
                </span>
                {!failure && (
                  <ul className='max-h-24 w-full overflow-auto text-xs text-muted-foreground'>
                    {selectedFiles.map((file, index) => (
                      <li key={index}>{file.name}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : error ? (
              <div className='flex items-center justify-center space-x-2'>
                <XMarkIcon className='h-6 w-6 text-destructive' />
                <span className='text-sm font-medium text-destructive'>
                  File(s) not uploaded
                </span>
              </div>
            ) : (
              <div className='font-medium text-muted-foreground'>
                Drop your files here or{' '}
                <span className='text-blue-600 dark:text-blue-400'>browse</span>
              </div>
            )}
            <input
              id='fileInput'
              type='file'
              multiple
              accept={ALLOWED_FILE_EXTENSIONS.join(',')}
              onChange={handleFileChange}
              className='hidden'
            />
            <span className='mt-2 block text-xs text-muted-foreground'>
              Maximum size per file: {MAX_FILE_SIZE_MB} MB
            </span>
          </div>
          <div className='flex items-start gap-3 rounded-lg border border-border bg-muted/50 p-3'>
            <Info
              aria-hidden='true'
              className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground'
            />
            <div className='space-y-1'>
              <p className='text-sm font-medium text-foreground'>
                Media stays as uploaded
              </p>
              <p className='text-xs leading-relaxed text-muted-foreground'>
                Images, videos, and audio are uploaded as is, without
                processing. Find them in the Media tab after uploading.
              </p>
            </div>
          </div>
          {failure && <UploadFailureNotice failure={failure} />}
          {fileErrors.length > 0 && (
            <div className='text-center text-sm text-destructive'>
              <p>Some files were discarded due to errors:</p>
              <ul className='max-h-24 w-full list-inside list-disc overflow-auto'>
                {fileErrors.map((err, index) => (
                  <li key={index}>{err}</li>
                ))}
              </ul>
              <Button
                variant='outline'
                size='sm'
                className='mt-2 h-7 px-2.5 text-xs text-foreground'
                onClick={() => {
                  close()
                  dispatch(askAboutMessage(fileErrors.join(' ')))
                }}
              >
                Ask DARE
              </Button>
            </div>
          )}
          {enableOcr && processingMode === DocumentProcessingMode.Advanced && (
            <div className='space-y-1.5'>
              <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
                <Label htmlFor='upload-vision-model'>Vision model</Label>
                <span className='text-xs text-muted-foreground'>
                  Reads scanned pages and figures
                </span>
              </div>
              <VisionModelSelect
                id='upload-vision-model'
                models={visionModels?.models ?? []}
                value={visionModels?.selected ?? ''}
                onChange={handleVisionModelChange}
                disabled={!visionModels}
              />
              {visionModelsError && (
                <p className='text-xs text-destructive'>{visionModelsError}</p>
              )}
            </div>
          )}
          <div className='flex items-center justify-between text-xs text-muted-foreground'>
            <span>
              Chunk size: {chunkSettings?.chunkSize ?? 1000}, overlap:{' '}
              {chunkSettings?.overlapSize ?? 20}
            </span>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type='button'
                  className='rounded-md p-1 hover:bg-accent'
                  aria-label='Learn about chunking'
                >
                  <Info className='h-4 w-4' />
                </button>
              </PopoverTrigger>
              <PopoverContent className='w-64 space-y-2 text-xs' align='end'>
                <p>
                  Files are split into overlapping chunks to improve recall
                  during search.
                </p>
                <ul className='list-disc space-y-1 pl-4'>
                  <li>
                    <span className='font-medium'>Chunk size:</span> number of
                    characters in each piece.
                  </li>
                  <li>
                    <span className='font-medium'>Overlap:</span> characters
                    carried into the next chunk to keep context.
                  </li>
                </ul>
                <p>Adjust the values with the gear icon before uploading.</p>
              </PopoverContent>
            </Popover>
          </div>
          {error && (
            <div className='text-center text-sm text-destructive'>{error}</div>
          )}
        </div>

        <DialogFooter className='flex justify-end gap-2'>
          <Button variant='outline' onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={handleUploadClick}
            disabled={selectedFiles.length === 0 || loading}
          >
            {loading
              ? 'Uploading...'
              : failure
                ? `Retry ${countFiles(failure.files.length)}`
                : 'Upload files'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default FileUploadModal
