import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  getFileViewerCapabilitiesAPI,
  reprocessFileAPI,
  uploadFileAPI,
  trashFilesAPI,
  getFilesAPI,
  checkJobStatusesAPI,
  getFoldersAPI,
  createFolderAPI,
  deleteFolderAPI,
  updateFolderAPI,
  moveFilesToFolderAPI,
  removeFileFromFolderAPI,
  updateFileTagsAPI,
  getSharedFilesAPI,
  importSharedFileAPI,
  shareFileWithUserAPI,
  togglePublicShareAPI,
  startFileOcrRunAPI,
  getVisionModelsAPI,
  updateVisionModelAPI,
  bulkTagFilesAPI,
  bulkUntagFilesAPI,
  searchFileContentsAPI,
  getDeletedFilesAPI,
  restoreFilesAPI,
  purgeFilesAPI,
} from '../../api/files'
import {
  BulkTagRequest,
  DeletedFile,
  MyFile,
  MyFolder,
  FileReprocessingRequest,
  FileUploadResult,
  FolderUploadFailure,
} from '../types/files'
import {
  DocumentProcessingMode,
  FOLDER_UPLOAD_BATCH_FILES,
  UPLOAD_BATCH_FILES,
} from '@/utils/constants/file'
import { toUploadBatches } from '@/utils/uploadBatches'
import { pinSession } from '@/utils/authTokens'

export const startFileOcrRun = createAsyncThunk(
  'files/startFileOcrRun',
  async (
    {
      fileId,
      pageLimit,
      modelIdentifier,
    }: { fileId: number; pageLimit: number; modelIdentifier: string },
    thunkAPI
  ) => {
    try {
      return await startFileOcrRunAPI(fileId, pageLimit, modelIdentifier)
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const fetchVisionModels = createAsyncThunk(
  'files/fetchVisionModels',
  async (_, thunkAPI) => {
    try {
      return await getVisionModelsAPI()
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const updateVisionModel = createAsyncThunk(
  'files/updateVisionModel',
  async (modelIdentifier: string, thunkAPI) => {
    try {
      return await updateVisionModelAPI(modelIdentifier)
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const getFiles = createAsyncThunk(
  'files/getFiles',
  async (_, thunkAPI) => {
    try {
      const response = await getFilesAPI()
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const getDeletedFiles = createAsyncThunk<
  DeletedFile[],
  void,
  { rejectValue: string }
>('files/getDeletedFiles', async (_, thunkAPI) => {
  try {
    return await getDeletedFilesAPI()
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const restoreDeletedFiles = createAsyncThunk<
  number[],
  number[],
  { rejectValue: string }
>('files/restoreDeletedFiles', async (fileIds, thunkAPI) => {
  try {
    await restoreFilesAPI(fileIds)
    // Restored files rejoin their folders and tags.
    thunkAPI.dispatch(getFiles())
    thunkAPI.dispatch(getFolders())
    return fileIds
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const purgeDeletedFiles = createAsyncThunk<
  number[],
  number[],
  { rejectValue: string }
>('files/purgeDeletedFiles', async (fileIds, thunkAPI) => {
  try {
    await purgeFilesAPI(fileIds)
    return fileIds
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const updateFileTags = createAsyncThunk(
  'files/updateFileTags',
  async (
    { fileId, tagIds }: { fileId: number; tagIds: number[] },
    thunkAPI
  ) => {
    try {
      const response = await updateFileTagsAPI(fileId, tagIds)
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const uploadNewFile = createAsyncThunk(
  'files/uploadNewFile',
  async ({
    files,
    tags,
    processingMode = DocumentProcessingMode.Advanced,
  }: {
    files: File[]
    tags: number[]
    processingMode?: DocumentProcessingMode
  }): Promise<FileUploadResult> => {
    const result: FileUploadResult = {
      uploaded: [],
      failedPositions: [],
      failureReason: '',
    }
    const requireSameSession = pinSession()
    let position = 0
    for (const batch of toUploadBatches(files, UPLOAD_BATCH_FILES)) {
      const formData = new FormData()
      formData.append('processing_mode', processingMode)
      batch.forEach((file) => {
        formData.append('files', file)
        formData.append('names', file.name)
      })
      if (tags && tags.length > 0) {
        formData.append('tags', JSON.stringify(tags))
      }
      const start = position
      position += batch.length
      try {
        result.uploaded.push(...(await uploadFileAPI(formData)))
      } catch (error) {
        result.failedPositions.push(...batch.map((_, index) => start + index))
        result.failureReason = (error as Error).message
      }
      requireSameSession()
    }
    return result
  }
)

export const trashFiles = createAsyncThunk(
  'files/trashFiles',
  async (fileIds: number[], thunkAPI) => {
    try {
      await trashFilesAPI(fileIds)
      thunkAPI.dispatch(getDeletedFiles())
      return fileIds
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const checkJobStatuses = createAsyncThunk(
  'files/checkJobStatuses',
  async (fileIds: number[], thunkAPI) => {
    try {
      const response = await checkJobStatusesAPI(fileIds)
      return response.map((item) => ({
        fileId: item.fileId,
        status: item.statusCode,
        jobId: item.jobId,
        jobStatus: item.jobStatus,
        processingStage: item.processingStage,
        parserName: item.parserName,
      }))
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const getFolders = createAsyncThunk(
  'files/getFolders',
  async (_, thunkAPI) => {
    try {
      const response = await getFoldersAPI()
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const createFolder = createAsyncThunk(
  'files/createFolder',
  async (name: string, thunkAPI) => {
    try {
      const response = await createFolderAPI(name)
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const deleteFolder = createAsyncThunk(
  'files/deleteFolder',
  async (id: number, thunkAPI) => {
    try {
      await deleteFolderAPI(id)
      return id
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const updateFolder = createAsyncThunk(
  'files/updateFolder',
  async ({ id, name }: { id: number; name: string }, thunkAPI) => {
    try {
      const response = await updateFolderAPI(id, name)
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const moveFilesToFolder = createAsyncThunk(
  'files/moveFilesToFolder',
  async (
    { fileIds, folderId }: { fileIds: number[]; folderId: number },
    thunkAPI
  ) => {
    try {
      await moveFilesToFolderAPI(fileIds, folderId)
      return { fileIds, folderId }
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const removeFileFromFolder = createAsyncThunk(
  'files/removeFileFromFolder',
  async (
    { fileId, folderId }: { fileId: number; folderId: number },
    thunkAPI
  ) => {
    try {
      await removeFileFromFolderAPI(fileId, folderId)
      return { fileId, folderId }
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

const folderBatchForm = (batch: File[], folderId: number): FormData => {
  const formData = new FormData()
  formData.append('folder_id', String(folderId))
  batch.forEach((file) => {
    formData.append('files', file)
    formData.append('names', file.name)
  })
  return formData
}

/** Creates the folder, then saves each size-capped batch into it. When a
 *  batch fails, the files saved before it stay; an empty folder is removed. */
export const uploadFolder = createAsyncThunk<
  MyFolder,
  { files: File[]; folderName: string },
  { rejectValue: FolderUploadFailure }
>('files/uploadFolder', async ({ files, folderName }, thunkAPI) => {
  const fail = (error: unknown, uploaded: number) =>
    thunkAPI.rejectWithValue({
      reason: (error as Error).message,
      folderName,
      uploaded,
      total: files.length,
    })

  const requireSameSession = pinSession()
  let folder: MyFolder
  try {
    folder = await createFolderAPI(folderName)
  } catch (error) {
    return fail(error, 0)
  }

  const uploaded: MyFile[] = []
  try {
    for (const batch of toUploadBatches(files, FOLDER_UPLOAD_BATCH_FILES)) {
      requireSameSession()
      uploaded.push(...(await uploadFileAPI(folderBatchForm(batch, folder.id))))
    }
  } catch (error) {
    // An empty folder would block its name. If removing it fails too, the
    // dialog's folder refresh shows it.
    if (uploaded.length === 0) {
      await deleteFolderAPI(folder.id).catch(() => undefined)
    }
    return fail(error, uploaded.length)
  }
  return { ...folder, files: uploaded, fileCount: uploaded.length }
})

export const getSharedFiles = createAsyncThunk(
  'files/getSharedFiles',
  async (_, thunkAPI) => {
    try {
      const response = await getSharedFilesAPI()
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const importSharedFile = createAsyncThunk(
  'files/importSharedFile',
  async (fileId: number, thunkAPI) => {
    try {
      const response = await importSharedFileAPI(fileId)
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const shareFileWithUser = createAsyncThunk(
  'files/shareFileWithUser',
  async ({ fileId, email }: { fileId: number; email: string }, thunkAPI) => {
    try {
      await shareFileWithUserAPI(fileId, email)
      return fileId
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const togglePublicShare = createAsyncThunk(
  'files/togglePublicShare',
  async (
    {
      fileId,
      shareWithEveryone,
    }: { fileId: number; shareWithEveryone: boolean },
    thunkAPI
  ) => {
    try {
      const response = await togglePublicShareAPI(fileId, shareWithEveryone)
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const fetchFileViewerCapabilities = createAsyncThunk(
  'files/fetchFileViewerCapabilities',
  async (fileId: number) => getFileViewerCapabilitiesAPI(fileId)
)

export const reprocessFile = createAsyncThunk(
  'files/reprocessFile',
  async (request: FileReprocessingRequest, thunkAPI) => {
    try {
      return await reprocessFileAPI(request)
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const bulkTagFiles = createAsyncThunk(
  'files/bulkTagFiles',
  async (request: BulkTagRequest, thunkAPI) => {
    try {
      return await bulkTagFilesAPI(request)
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const bulkUntagFiles = createAsyncThunk(
  'files/bulkUntagFiles',
  async (request: BulkTagRequest, thunkAPI) => {
    try {
      return await bulkUntagFilesAPI(request)
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const searchFileContents = createAsyncThunk(
  'files/searchFileContents',
  async (query: string, thunkAPI) => {
    try {
      const { results } = await searchFileContentsAPI(query)
      return results
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

/** Deletes the files first, so a failure leaves the folder to retry from. */
export const deleteFolderWithFiles = createAsyncThunk(
  'files/deleteFolderWithFiles',
  async (
    { folderId, fileIds }: { folderId: number; fileIds: number[] },
    thunkAPI
  ) => {
    if (fileIds.length > 0) {
      await thunkAPI.dispatch(trashFiles(fileIds)).unwrap()
    }
    await thunkAPI.dispatch(deleteFolder(folderId)).unwrap()
    await thunkAPI.dispatch(getFolders())
  }
)
