import type { Middleware, UnknownAction } from '@reduxjs/toolkit'
import {
  closeArtifact,
  holdAction,
  openArtifact,
  setEditing,
} from '../artifactSlice'
import { updateActiveConversation } from '../conversationSlice'
import type { RootState } from '../store'

/** Whether this would take the open editor away. */
const leavesEditor = (action: unknown, { conversation }: RootState) => {
  if (updateActiveConversation.match(action))
    return (
      action.payload?.conversationId !==
      conversation.activeConversation?.conversationId
    )
  if (setEditing.match(action)) return !action.payload
  return openArtifact.match(action) || closeArtifact.match(action)
}

/**
 * What would throw away typed text waits until the person has decided. Whoever
 * dispatched it does not notice that it was held.
 */
export const unsavedChangesMiddleware: Middleware =
  ({ getState }) =>
  (next) =>
  (action) => {
    const state = getState() as RootState
    const mustWait = state.artifact.hasChanges && leavesEditor(action, state)
    return next(mustWait ? holdAction(action as UnknownAction) : action)
  }
