import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  createSnippetArtifactAPI,
  downloadArtifactAPI,
  getArtifactAPI,
  getArtifactsAPI,
  updateArtifactContentAPI,
} from '@/api/artifacts'
import { ArtifactDownloadFormat } from '@/utils/constants/artifactDownloads'
import { getErrorMessage } from '@/utils/errorHandler'
import { readAsDataUrl } from '@/utils/files'
import { socketReportArtifact } from '../middleware/socketMiddleware'
import type { AppDispatch, RootState } from '../store'
import type {
  Artifact,
  ArtifactSidecarTab,
  SnippetArtifactRequest,
} from '../types/artifact'

interface Rejection {
  rejectValue: string
}

export const fetchArtifacts = createAsyncThunk<Artifact[], string, Rejection>(
  'artifact/fetchArtifacts',
  async (conversationId, { rejectWithValue }) => {
    try {
      return await getArtifactsAPI(conversationId)
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

/** Of a workflow's artifacts only a PDF comes without its content. */
const downloadPdf = async (artifact: Artifact): Promise<Artifact> => {
  const { blob } = await downloadArtifactAPI(
    artifact.id,
    ArtifactDownloadFormat.PDF
  )
  return { ...artifact, content: await readAsDataUrl(blob) }
}

/** Gets the content that a list left out. */
export const fetchArtifactContent = createAsyncThunk<
  Artifact,
  Artifact,
  Rejection
>('artifact/fetchArtifactContent', async (artifact, { rejectWithValue }) => {
  const { conversationId, id } = artifact
  try {
    return conversationId
      ? await getArtifactAPI(conversationId, id)
      : await downloadPdf(artifact)
  } catch (error) {
    return rejectWithValue(getErrorMessage(error))
  }
})

/** Saves an edit by hand as the next version. */
export const saveArtifactContent = createAsyncThunk<
  Artifact,
  { artifactId: number; content: string },
  Rejection
>(
  'artifact/saveArtifactContent',
  async ({ artifactId, content }, { rejectWithValue }) => {
    try {
      return await updateArtifactContentAPI(artifactId, content)
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

/** Opens a code block of a reply beside the chat, on the given view. */
export const openSnippetArtifact = createAsyncThunk<
  Artifact,
  {
    conversationId: string
    request: SnippetArtifactRequest
    tab: ArtifactSidecarTab
  },
  Rejection
>(
  'artifact/openSnippetArtifact',
  async ({ conversationId, request }, { rejectWithValue }) => {
    try {
      return await createSnippetArtifactAPI(conversationId, request)
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

/** A version made just now tells the server once whether it ran. */
export const reportArtifact =
  ({ id, conversationId }: Artifact, error: string | null) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    if (!conversationId) return
    if (!getState().artifact.unreportedIds.includes(id)) return
    dispatch(socketReportArtifact({ conversationId, artifactId: id, error }))
  }
