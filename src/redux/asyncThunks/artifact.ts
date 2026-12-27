import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  createSnippetArtifactAPI,
  downloadArtifactAPI,
  getArtifactAPI,
  getArtifactsAPI,
  updateArtifactContentAPI,
} from '@/api/artifacts'
import { getErrorMessage } from '@/utils/errorHandler'
import { readAsDataUrl } from '@/utils/files'
import { holdAction, openArtifact, setHasChanges } from '../artifactSlice'
import { selectOpenChatId } from '../conversationSlice'
import { socketReportArtifact } from '../middleware/socketMiddleware'
import type { AppDispatch, RootState } from '../store'
import type { Artifact, SnippetArtifactRequest } from '../types/artifact'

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
  const { blob } = await downloadArtifactAPI(artifact.id, 'pdf')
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

/** Opens a code block of a reply beside the chat, to look at or to change. */
export const openSnippetArtifact = createAsyncThunk<
  void,
  {
    conversationId: string
    request: SnippetArtifactRequest
    isEditing: boolean
  },
  Rejection & { state: RootState }
>(
  'artifact/openSnippetArtifact',
  async (
    { conversationId, request, isEditing },
    { dispatch, getState, rejectWithValue }
  ) => {
    try {
      const artifact = await createSnippetArtifactAPI(conversationId, request)
      if (selectOpenChatId(getState()) === conversationId)
        dispatch(openArtifact(artifact, isEditing))
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

/** Goes on with what was held back, without the changes. */
export const discardChanges =
  () => (dispatch: AppDispatch, getState: () => RootState) => {
    const { heldAction } = getState().artifact
    dispatch(setHasChanges(false))
    dispatch(holdAction(null))
    if (heldAction) dispatch(heldAction)
  }

/** A version made just now tells the server once whether it ran. */
export const reportArtifact =
  ({ id, conversationId }: Artifact, error: string | null) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    if (!conversationId) return
    if (!getState().artifact.unreportedIds.includes(id)) return
    dispatch(socketReportArtifact({ conversationId, artifactId: id, error }))
  }
