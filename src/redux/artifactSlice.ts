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
import { userLogout } from './asyncThunks/user'
import { selectOpenChatId, updateActiveConversation } from './conversationSlice'
import { SOCKET_REPORT_ARTIFACT } from './middleware/socketMiddleware'
import type { RootState } from './store'
import type {
  Artifact,
  ArtifactReport,
  ArtifactState,
  SavedArtifact,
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
  hasChanges: false,
  heldAction: null,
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
  state.isEditing = false
  state.hasChanges = false
  state.heldAction = null
}

const open = (state: ArtifactState, artifact: Artifact) => {
  remember(state, artifact)
  show(state, artifact.id)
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
        open(state, action.payload.artifact)
        state.isEditing = action.payload.isEditing
      },
    },
    closeArtifact(state) {
      show(state, null)
    },
    setFullScreen(state, action: PayloadAction<boolean>) {
      state.isFullScreen = action.payload
    },
    setEditing(state, action: PayloadAction<boolean>) {
      state.isEditing = action.payload
    },
    setHasChanges(state, action: PayloadAction<boolean>) {
      state.hasChanges = action.payload
    },
    /** Keeps what would lose the changes, or lets go of it. */
    holdAction(state, action: PayloadAction<UnknownAction | null>) {
      state.heldAction = action.payload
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
      .addCase(saveArtifactContent.fulfilled, (state, { payload, meta }) => {
        const isStillOpen = state.openArtifactId === meta.arg.artifactId
        if (isStillOpen) open(state, payload)
        else remember(state, payload)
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
      .addMatcher(isReport, (state, { payload }) => {
        state.unreportedIds = state.unreportedIds.filter(
          (id) => id !== payload.artifactId
        )
      })
      .addMatcher(isMessage, (state, { payload }) => {
        const isNewRun = payload.regenerate && payload.streaming
        if (!isNewRun) return
        // As on the server: what the last run made stays in the chat, without
        // its place in the reply.
        Object.values(state.artifacts)
          .filter(({ messageId }) => messageId === Number(payload.id))
          .forEach((artifact) => {
            artifact.messageId = null
          })
      })
  },
})

export const {
  openArtifact,
  closeArtifact,
  setFullScreen,
  setEditing,
  setHasChanges,
  holdAction,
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

const selectMadeIn = createSelector(
  [selectAll, (_: RootState, messageId: string) => Number(messageId)],
  (artifacts, messageId) =>
    newestVersions(
      artifacts.filter((artifact) => artifact.messageId === messageId)
    )
)

/** The visuals of a reply, each in the last version that the reply made. */
export const selectVisualsIn = createSelector([selectMadeIn], (made) =>
  made.filter(isInReply)
)

/** Everything else made in a reply, in the same way. */
export const selectCardsIn = createSelector([selectMadeIn], (made) =>
  made.filter((artifact) => !isInReply(artifact))
)

/**
 * What a reply made before it was written anew. Such a version has lost its
 * reply, so its time tells: until the next message, only this reply made things.
 */
export const selectMadeBefore = createSelector(
  [
    selectAll,
    ({ conversation }: RootState) => conversation.activeConversationMessages,
    (_: RootState, messageId: string) => messageId,
  ],
  (artifacts, messages, messageId) => {
    const at = messages.findIndex(({ id }) => id === messageId)
    const [start, end = Infinity] = messages
      .slice(at, at + 2)
      .map(({ createdAt }) => Date.parse(createdAt))
    const isFromHere = ({ messageId, position, createdAt }: Artifact) =>
      messageId === null &&
      position !== null &&
      Date.parse(createdAt) >= start &&
      Date.parse(createdAt) < end
    return newestVersions(artifacts.filter(isFromHere))
  }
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

export default artifactSlice.reducer
