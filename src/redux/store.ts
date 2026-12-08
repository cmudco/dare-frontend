import { configureStore } from '@reduxjs/toolkit'
import * as Sentry from '@sentry/react'
import userReducer from './userSlice'
import accessRequestReducer from './accessRequestSlice'
import fileReducer from './fileSlice'
import conversationReducer from './conversationSlice'
import promptReducer from './promptSlice'
import promptsLibraryReducer from './promptsLibrarySlice'
import agentReducer from './agentSlice'
import tagsReducer from './tagslice'
import workflowReducer from './workflowSlice'
import workflowBuilderReducer from './workflowBuilder'
import billingReducer from './billingSlice'
import themeReducer from './themeSlice'
import notificationReducer from './notificationSlice'
import apiKeysReducer from './apiKeysSlice'
import artifactReducer from './artifactSlice'
import mcpReducer from './mcpSlice'
import dareToolsReducer from './dareToolsSlice'
import memoryReducer from './memorySlice'
import groupMemoryReducer from './groupMemorySlice'
import accountDataReducer from './accountDataSlice'
import socketReducer from './slices/socketSlice'
import feedbackReducer from './feedbackSlice'
import sharingReducer from './sharingSlice'
import conversationTourReducer from './conversationTourSlice'
import featureFlagsReducer from './featureFlagsSlice'
import researchReducer from './researchSlice'
import libraryReducer from './librarySlice'
import projectReducer from './projectSlice'
import assistantReducer from './assistantSlice'
import releaseNotesReducer from './releaseNotesSlice'
import assessmentReducer from './assessmentSlice'
import { socketMiddleware } from './middleware/socketMiddleware'
import { workflowSocketMiddleware } from './middleware/workflowSocketMiddleware'
import { assistantSocketMiddleware } from './middleware/assistantSocketMiddleware'
import ensembleReducer from './ensembleSlice'
import messageQueueReducer from './messageQueueSlice'
import { saveDraftsToLocalStorage } from '../utils/draftStorage'
import { debugLog, setDebugLogsAccessor } from '@/utils/debugLogger'

const sentryReduxEnhancer = Sentry.createReduxEnhancer({})

export const store = configureStore({
  reducer: {
    user: userReducer,
    accessRequest: accessRequestReducer,
    files: fileReducer,
    conversation: conversationReducer,
    prompt: promptReducer,
    promptsLibrary: promptsLibraryReducer,
    agent: agentReducer,
    tags: tagsReducer,
    workflow: workflowReducer,
    workflowBuilder: workflowBuilderReducer,
    billing: billingReducer,
    theme: themeReducer,
    notification: notificationReducer,
    apiKeys: apiKeysReducer,
    artifact: artifactReducer,
    socket: socketReducer,
    feedback: feedbackReducer,
    mcp: mcpReducer,
    dareTools: dareToolsReducer,
    memory: memoryReducer,
    groupMemory: groupMemoryReducer,
    accountData: accountDataReducer,
    sharing: sharingReducer,
    conversationTour: conversationTourReducer,
    featureFlags: featureFlagsReducer,
    research: researchReducer,
    library: libraryReducer,
    project: projectReducer,
    ensemble: ensembleReducer,
    assistant: assistantReducer,
    releaseNotes: releaseNotesReducer,
    assessment: assessmentReducer,
    messageQueue: messageQueueReducer,
  },
  middleware: (getDefaultMiddleware) => {
    // Draft persistence middleware
    const draftPersistenceMiddleware: ReturnType<
      typeof getDefaultMiddleware
    >[number] = (storeApi) => (next) => (action) => {
      const result = next(action)
      if (
        typeof action === 'object' &&
        action &&
        'type' in action &&
        typeof action.type === 'string' &&
        action.type.startsWith('conversation/') &&
        (action.type.includes('saveDraftForConversation') ||
          action.type.includes('clearDraftForConversation') ||
          action.type.includes('clearOldDrafts'))
      ) {
        const state = storeApi.getState()
        saveDraftsToLocalStorage(state.conversation.conversationDrafts)
      }
      return result
    }

    const middlewares = getDefaultMiddleware({
      serializableCheck: {
        // Ignore audioBlob in voice message actions (Blob is not serializable)
        ignoredActions: ['socket/sendVoiceMessage'],
        // Setting this list replaces the toolkit's own, so its defaults are
        // repeated: a thunk's argument (a File to upload) is never stored.
        ignoredActionPaths: [
          'meta.arg',
          'meta.baseQueryMeta',
          'payload.audioBlob',
        ],
      },
    }).concat(draftPersistenceMiddleware)

    debugLog('🔌 Socket.IO middleware registered')
    return middlewares
      .concat(socketMiddleware)
      .concat(workflowSocketMiddleware)
      .concat(assistantSocketMiddleware)
  },
  enhancers: (getDefaultEnhancers) =>
    getDefaultEnhancers().concat(sentryReduxEnhancer),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

// Wire debugLogger to the store now that it's fully initialized. Doing this
// here (rather than via a circular import inside debugLogger.ts) keeps store
// exports out of TDZ during module evaluation.
setDebugLogsAccessor(
  () => store.getState().featureFlags.flags.enableDebugLogs === true
)
