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
  uploadFolderAPI,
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
} from '../types/files'
import { DocumentProcessingMode } from '@/utils/constants/file'

const BATCH_SIZE = 5
// The proxy's body limit (client_max_body_size 100M in the deployment guide)
// applies to the whole request, so a batch stays under it with room to spare.
const BATCH_BYTES = 80 * 1024 * 1024
// Django accepts at most 100 files in one request (DATA_UPLOAD_MAX_NUMBER_FILES).
const FOLDER_BATCH_SIZE = 100

/** At most maxFiles files and BATCH_BYTES per batch. A file larger than
 *  BATCH_BYTES is sent on its own. */
const toUploadBatches = (files: File[], maxFiles = BATCH_SIZE): File[][] => {
  const batches: File[][] = []
  let batch: File[] = []
  let batchBytes = 0
  for (const file of files) {
    const full =
      batch.length === maxFiles || batchBytes + file.size > BATCH_BYTES
    if (batch.length > 0 && full) {
      batches.push(batch)
      batch = []
      batchBytes = 0
    }
    batch.push(file)
    batchBytes += file.size
  }
  if (batch.length > 0) batches.push(batch)
  return batches
}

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
  async (
    {
      files,
      tags,
      processingMode = DocumentProcessingMode.Advanced,
    }: {
      files: File[]
      tags: number[]
      processingMode?: DocumentProcessingMode
    },
    thunkAPI
  ) => {
    try {
      const responses: MyFile[] = []
      for (const batch of toUploadBatches(files)) {
        const formData = new FormData()
        formData.append('processing_mode', processingMode)
        batch.forEach((file) => {
          formData.append('files', file)
          formData.append('names', file.name)
        })
        if (tags && tags.length > 0) {
          formData.append('tags', JSON.stringify(tags))
        }
        const response = await uploadFileAPI(formData)
        response.forEach((file) => {
          responses.push(file)
        })
      }

      return responses
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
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

export const uploadFolder = createAsyncThunk(
  'files/uploadFolder',
  async (
    { files, folderName }: { files: File[]; folderName: string },
    thunkAPI
  ) => {
    const toFormData = (batch: File[]) => {
      const formData = new FormData()
      batch.forEach((file) => {
        formData.append('files', file)
        const relativePath = file.webkitRelativePath || file.name
        const fileName = relativePath.split('/').pop() || file.name
        formData.append('names', fileName)
      })
      return formData
    }

    const batches = toUploadBatches(files, FOLDER_BATCH_SIZE)

    // A folder that fits in one request is created with its files in one
    // transaction, so a failure leaves nothing behind.
    if (batches.length <= 1) {
      try {
        const formData = toFormData(files)
        formData.append('name', folderName)
        return await uploadFolderAPI(formData)
      } catch (error) {
        return thunkAPI.rejectWithValue((error as Error).message)
      }
    }

    // A larger folder is created empty, then each batch is uploaded and moved
    // into it. If a batch fails, the files uploaded before it are kept.
    let folder: MyFolder
    try {
      folder = await createFolderAPI(folderName)
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }

    const uploaded: MyFile[] = []
    let filed = 0
    try {
      for (const batch of batches) {
        const batchFiles = await uploadFileAPI(toFormData(batch))
        uploaded.push(...batchFiles)
        await moveFilesToFolderAPI(
          batchFiles.map((file) => file.id),
          folder.id
        )
        filed += batchFiles.length
      }
    } catch (error) {
      const reason = (error as Error).message
      if (uploaded.length === 0) {
        // Remove the empty folder so the same name can be used again. If that
        // fails too, refresh the folders so it at least shows up.
        try {
          await deleteFolderAPI(folder.id)
        } catch {
          await thunkAPI.dispatch(getFolders())
        }
        return thunkAPI.rejectWithValue(reason)
      }
      // Wait for the refresh, so a failed refresh cannot replace this error.
      await Promise.all([
        thunkAPI.dispatch(getFiles()),
        thunkAPI.dispatch(getFolders()),
      ])
      const where =
        filed === uploaded.length
          ? `They are in "${folderName}".`
          : `${uploaded.length - filed} of them could not be added to "${folderName}".`
      return thunkAPI.rejectWithValue(
        `Uploaded ${uploaded.length} of ${files.length} files before the ` +
          `upload failed: ${reason}. ${where} Upload the rest, then use ` +
          `Add to folder.`
      )
    }

    return { ...folder, files: uploaded, fileCount: uploaded.length }
  }
)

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
