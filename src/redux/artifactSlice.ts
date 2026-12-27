import {
  createAction,
  createSelector,
  createSlice,
  type PayloadAction,
  type UnknownAction,
} from '@reduxjs/toolkit'
import { ArtifactKind } from '@/utils/constants/artifact'
import {
  ARTIFACT_SIDECAR_MAX_WIDTH,
  ARTIFACT_SIDECAR_MIN_WIDTH,
} from '@/utils/constants/layout'
import {
  fetchArtifactContent,
  fetchArtifacts,
  openSnippetArtifact,
  saveArtifactContent,
} from './asyncThunks/artifact'
import { userLogout } from './asyncThunks/user'
import { updateActiveConversation } from './conversationSlice'
import { SOCKET_REPORT_ARTIFACT } from './middleware/socketMiddleware'
import type { RootState } from './store'
import type {
  Artifact,
  ArtifactReport,
  ArtifactSidecarTab,
  ArtifactState,
} from './types/artifact'
import type { Message } from './types/conversation'

/** A model or a tool saved a version, in a chat or in a workflow run. */
export const artifactSaved = createAction<Artifact>('socket/artifact_saved')

const initialState: ArtifactState = {
  artifacts: {},
  unreportedIds: [],
  openArtifactId: null,
  sidecarWidth: 640,
  sidecarFullscreen: false,
  sidecarTab: 'preview',
}

/** A version never changes, so content that is known stays known. */
const remember = (state: ArtifactState, artifact: Artifact) => {
  const known = state.artifacts[artifact.id]
  state.artifacts[artifact.id] = {
    ...artifact,
    content: artifact.content ?? known?.content ?? null,
  }
}

const close = (state: ArtifactState) => {
  state.openArtifactId = null
  state.sidecarFullscreen = false
}

const open = (state: ArtifactState, artifact: Artifact) => {
  const { artifacts, openArtifactId } = state
  const shown = openArtifactId === null ? null : artifacts[openArtifactId]
  remember(state, artifact)
  // Another version keeps the view; another thing starts on its first one.
  if (shown?.groupId !== artifact.groupId) state.sidecarTab = 'preview'
  state.openArtifactId = artifact.id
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
    openArtifact(state, action: PayloadAction<Artifact>) {
      open(state, action.payload)
    },
    closeArtifact: close,
    setSidecarWidth(state, action: PayloadAction<number>) {
      state.sidecarWidth = Math.min(
        Math.max(action.payload, ARTIFACT_SIDECAR_MIN_WIDTH),
        ARTIFACT_SIDECAR_MAX_WIDTH
      )
    },
    toggleSidecarFullscreen(state) {
      state.sidecarFullscreen = !state.sidecarFullscreen
    },
    setSidecarTab(state, action: PayloadAction<ArtifactSidecarTab>) {
      state.sidecarTab = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(artifactSaved, (state, { payload }) => {
        // The same event can come twice.
        if (payload.id in state.artifacts) return
        remember(state, payload)
        if (payload.conversationId) state.unreportedIds.push(payload.id)
        if (!isInReply(payload)) open(state, payload)
      })
      .addCase(fetchArtifacts.fulfilled, (state, { payload }) => {
        payload.forEach((artifact) => remember(state, artifact))
      })
      .addCase(fetchArtifactContent.fulfilled, (state, { payload }) => {
        remember(state, payload)
      })
      .addCase(saveArtifactContent.fulfilled, (state, { payload }) => {
        open(state, payload)
      })
      .addCase(openSnippetArtifact.fulfilled, (state, { payload, meta }) => {
        open(state, payload)
        state.sidecarTab = meta.arg.tab
      })
      .addCase(updateActiveConversation, (state) => {
        close(state)
        state.unreportedIds = []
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
  setSidecarWidth,
  toggleSidecarFullscreen,
  setSidecarTab,
} = artifactSlice.actions

/** All versions, oldest first: number keys keep their order in an object. */
const selectAll = createSelector(
  [(state: RootState) => state.artifact.artifacts],
  (artifacts) => Object.values(artifacts)
)

const selectOpenChatId = (state: RootState) =>
  state.conversation.activeConversation?.conversationId ?? null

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

/** All versions of a thing, newest first. */
export const selectVersions = createSelector(
  [selectAll, (_: RootState, groupId: number) => groupId],
  (artifacts, groupId) =>
    artifacts.filter((artifact) => artifact.groupId === groupId).reverse()
)

/** The newest version of everything made in the open chat, newest first. */
export const selectMadeInChat = createSelector(
  [selectAll, selectOpenChatId],
  (artifacts, conversationId) =>
    newestVersions(
      artifacts.filter((artifact) => artifact.conversationId === conversationId)
    ).reverse()
)

/** What lies open beside the chat. A late event of another chat opens nothing. */
export const selectOpenArtifact = (state: RootState) => {
  const { artifacts, openArtifactId } = state.artifact
  const artifact = openArtifactId === null ? null : artifacts[openArtifactId]
  return artifact?.conversationId === selectOpenChatId(state) ? artifact : null
}

export default artifactSlice.reducer
