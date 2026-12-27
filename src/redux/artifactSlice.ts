import {
  createAction,
  createSelector,
  createSlice,
  type PayloadAction,
  type UnknownAction,
} from '@reduxjs/toolkit'
import { ArtifactKind } from '@/utils/constants/artifact'
import {
  fetchArtifactContent,
  fetchArtifacts,
  saveArtifactContent,
} from './asyncThunks/artifact'
import {
  deleteConversation,
  deleteMultipleConversations,
} from './asyncThunks/conversation'
import { deleteProject } from './asyncThunks/project'
import { userLogout } from './asyncThunks/user'
import { selectOpenChatId, updateActiveConversation } from './conversationSlice'
import { SOCKET_REPORT_ARTIFACT } from './middleware/socketMiddleware'
import type { RootState } from './store'
import type {
  Artifact,
  ArtifactReport,
  ArtifactState,
  SavedArtifact,
  SourceEdit,
} from './types/artifact'
import type { Message } from './types/conversation'

/** A model or a tool saved a version, in a chat or in a workflow run. */
export const artifactSaved = createAction(
  'socket/artifact_saved',
  (artifact: SavedArtifact, mayOpen = true) => ({
    payload: artifact,
    meta: { mayOpen },
  })
)

/** What the steps of a workflow run have made. */
export const stepArtifactsReceived = createAction<Artifact[]>(
  'artifact/stepArtifactsReceived'
)

const initialState: ArtifactState = {
  artifacts: {},
  failedChatId: null,
  unreportedIds: [],
  openArtifactId: null,
  isFullScreen: false,
  isEditing: false,
  unsaved: {},
  savingIds: [],
}

/** A version never changes, so content that is known stays known. */
const remember = (state: ArtifactState, artifact: Artifact) => {
  const known = state.artifacts[artifact.id]
  state.artifacts[artifact.id] = {
    ...artifact,
    content: artifact.content ?? known?.content ?? null,
  }
}

const show = (state: ArtifactState, artifactId: number | null) => {
  state.openArtifactId = artifactId
  state.isFullScreen = state.isFullScreen && artifactId !== null
  // Text that waits to be saved is what the person came back for.
  state.isEditing = artifactId !== null && artifactId in state.unsaved
}

/** Nobody can come back to what was typed in a deleted chat. */
const forgetChats = (state: ArtifactState, conversationIds: string[]) => {
  for (const [id, { conversationId }] of Object.entries(state.unsaved))
    if (conversationId && conversationIds.includes(conversationId))
      delete state.unsaved[Number(id)]
}

/** A visual made in a reply is shown there. */
const isInReply = ({ kind, messageId }: Artifact) =>
  kind === ArtifactKind.VISUAL && messageId !== null

const isMessage = (
  action: UnknownAction
): action is PayloadAction<Message & { regenerate?: boolean }> =>
  action.type === 'socket/message'

const isReport = (
  action: UnknownAction
): action is PayloadAction<ArtifactReport> =>
  action.type === SOCKET_REPORT_ARTIFACT

const artifactSlice = createSlice({
  name: 'artifact',
  initialState,
  reducers: {
    openArtifact: {
      prepare: (artifact: Artifact, isEditing = false) => ({
        payload: { artifact, isEditing },
      }),
      reducer(
        state,
        action: PayloadAction<{ artifact: Artifact; isEditing: boolean }>
      ) {
        remember(state, action.payload.artifact)
        show(state, action.payload.artifact.id)
        state.isEditing ||= action.payload.isEditing
      },
    },
    closeArtifact(state) {
      show(state, null)
    },
    setFullScreen(state, action: PayloadAction<boolean>) {
      state.isFullScreen = action.payload
    },
    startEditing(state) {
      state.isEditing = true
    },
    changeSource(state, { payload }: PayloadAction<SourceEdit>) {
      const { artifactId, content } = payload
      const { content: saved, conversationId } = state.artifacts[artifactId]
      if (content === saved) delete state.unsaved[artifactId]
      else state.unsaved[artifactId] = { content, conversationId }
    },
    /** Goes back to a version as it was saved. */
    discardChanges(state, { payload }: PayloadAction<number>) {
      delete state.unsaved[payload]
      state.isEditing = false
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(artifactSaved, (state, { payload, meta }) => {
        // The same event can come twice.
        if (payload.id in state.artifacts) return
        remember(state, payload)
        if (payload.conversationId) state.unreportedIds.push(payload.id)
        // Someone who is changing a source keeps it before them.
        const opens = meta.mayOpen && !isInReply(payload) && !state.isEditing
        if (opens) show(state, payload.id)
      })
      .addCase(stepArtifactsReceived, (state, { payload }) => {
        payload.forEach((artifact) => remember(state, artifact))
      })
      .addCase(fetchArtifacts.pending, (state) => {
        state.failedChatId = null
      })
      .addCase(fetchArtifacts.rejected, (state, { meta }) => {
        state.failedChatId = meta.arg
      })
      .addCase(fetchArtifacts.fulfilled, (state, { payload }) => {
        payload.forEach((artifact) => remember(state, artifact))
      })
      .addCase(fetchArtifactContent.fulfilled, (state, { payload }) => {
        remember(state, payload)
      })
      .addCase(saveArtifactContent.pending, (state, { meta }) => {
        state.savingIds.push(meta.arg.artifactId)
      })
      .addCase(saveArtifactContent.fulfilled, (state, { payload, meta }) => {
        const { artifactId } = meta.arg
        remember(state, payload)
        delete state.unsaved[artifactId]
        if (state.openArtifactId === artifactId) show(state, payload.id)
      })
      .addCase(deleteConversation.fulfilled, (state, { payload }) => {
        forgetChats(state, [payload])
      })
      .addCase(deleteMultipleConversations.fulfilled, (state, { payload }) => {
        forgetChats(state, payload)
      })
      .addCase(deleteProject.fulfilled, (state, { payload }) => {
        forgetChats(state, payload.conversationIds)
      })
      .addCase(updateActiveConversation, (state, { payload }) => {
        const { artifacts, openArtifactId } = state
        const shown = openArtifactId === null ? null : artifacts[openArtifactId]
        // The same chat can be set again, with other settings.
        if (!payload || shown?.conversationId !== payload.conversationId)
          show(state, null)
        // What a chat made is loaded again with it. Workflows have no chat.
        Object.values(artifacts)
          .filter(({ conversationId }) => conversationId)
          .filter(
            (artifact) => artifact.conversationId !== payload?.conversationId
          )
          .forEach(({ id }) => delete artifacts[id])
        state.unreportedIds = state.unreportedIds.filter(
          (id) => id in artifacts
        )
      })
      .addCase(userLogout.pending, () => initialState)
      .addMatcher(saveArtifactContent.settled, (state, { meta }) => {
        state.savingIds = state.savingIds.filter(
          (id) => id !== meta.arg.artifactId
        )
      })
      .addMatcher(isReport, (state, { payload }) => {
        state.unreportedIds = state.unreportedIds.filter(
          (id) => id !== payload.artifactId
        )
      })
      .addMatcher(isMessage, (state, { payload }) => {
        const isNewRun = payload.regenerate && payload.streaming
        if (!isNewRun) return
        // As on the server: it stays in the chat, but not in the reply.
        Object.values(state.artifacts)
          .filter(({ messageId }) => messageId === Number(payload.id))
          .forEach((artifact) => {
            artifact.isDraft = true
          })
      })
  },
})

export const {
  openArtifact,
  closeArtifact,
  setFullScreen,
  startEditing,
  changeSource,
  discardChanges,
} = artifactSlice.actions

/** All versions, oldest first: number keys keep their order in an object. */
const selectAll = createSelector(
  [(state: RootState) => state.artifact.artifacts],
  (artifacts) => Object.values(artifacts)
)

/** What each thing has become, in the order in which the things were made. */
const newestVersions = (artifacts: Artifact[]) => [
  ...new Map(
    artifacts.map((artifact) => [artifact.groupId, artifact])
  ).values(),
]

const selectAllFrom = createSelector(
  [selectAll, (_: RootState, messageId: string) => Number(messageId)],
  (artifacts, messageId) =>
    artifacts.filter((artifact) => artifact.messageId === messageId)
)

const selectMadeIn = createSelector([selectAllFrom], (artifacts) =>
  newestVersions(artifacts.filter(({ isDraft }) => !isDraft))
)

/** What a reply made before it was written anew. */
export const selectMadeBefore = createSelector([selectAllFrom], (artifacts) =>
  newestVersions(artifacts.filter(({ isDraft }) => isDraft))
)

/** The visuals of a reply, each in the last version that the reply made. */
export const selectVisualsIn = createSelector([selectMadeIn], (made) =>
  made.filter(isInReply)
)

/** Everything else made in a reply, in the same way. */
export const selectCardsIn = createSelector([selectMadeIn], (made) =>
  made.filter((artifact) => !isInReply(artifact))
)

/** All versions of a thing, newest first. */
export const selectVersions = createSelector(
  [selectAll, (_: RootState, groupId: number) => groupId],
  (artifacts, groupId) =>
    artifacts.filter((artifact) => artifact.groupId === groupId).reverse()
)

/** The newest version of everything made in the open chat, newest first. */
export const selectMadeInChat = createSelector(
  [selectAll, selectOpenChatId],
  (artifacts, chatId) =>
    newestVersions(
      artifacts.filter(
        ({ conversationId }) => chatId && conversationId === chatId
      )
    ).reverse()
)

/** What a step of a workflow made, each thing in its newest version. */
export const selectMadeByStep = createSelector(
  [selectAll, (_: RootState, artifactIds: number[]) => artifactIds],
  (artifacts, artifactIds) => {
    const groups = new Set(
      artifacts
        .filter(({ id }) => artifactIds.includes(id))
        .map(({ groupId }) => groupId)
    )
    return newestVersions(
      artifacts.filter(({ groupId }) => groups.has(groupId))
    )
  }
)

/** What lies open. An answer that comes after its chat was left opens nothing. */
export const selectOpenArtifact = (state: RootState) => {
  const { artifacts, openArtifactId } = state.artifact
  const artifact = openArtifactId === null ? null : artifacts[openArtifactId]
  return artifact?.conversationId === selectOpenChatId(state) ? artifact : null
}

/** Whether anything typed anywhere waits to be saved. */
export const selectHasUnsaved = ({ artifact }: RootState) =>
  Object.keys(artifact.unsaved).length > 0

export default artifactSlice.reducer
