import type { Dispatch } from '@reduxjs/toolkit'
import type { StepCompletedEvent } from '@/schemas/workflowSocket'
import { PANEL_FITS_BESIDE } from '@/utils/constants/artifact'
import { artifactSaved, stepArtifactsReceived } from '../artifactSlice'
import { selectOpenChatId } from '../conversationSlice'
import type { RootState } from '../store'
import type { Artifact, SavedArtifact } from '../types/artifact'
import type { WorkflowRun, WorkflowRunPayload } from '../types/workflow'
import { stepCompleted } from '../workflowBuilder/actions'

/**
 * On a narrow window the panel covers the chat, also a message half written.
 * After sending, the box often keeps the focus, but it is empty.
 */
const wouldCoverTyping = () => {
  const field = document.activeElement
  const isTyping = field instanceof HTMLTextAreaElement && field.value !== ''
  return isTyping && !window.matchMedia(PANEL_FITS_BESIDE).matches
}

/** A version saved just now. A chat that was left brings it when it is opened. */
export const receiveArtifact =
  (artifact: SavedArtifact) =>
  (dispatch: Dispatch, getState: () => RootState) => {
    if (artifact.conversationId === selectOpenChatId(getState()))
      dispatch(artifactSaved(artifact, !wouldCoverTyping()))
  }

const idsOf = (artifacts: Artifact[] = []) => artifacts.map(({ id }) => id)

/** What the steps made goes to its one place; a step keeps the ids. */
export const receiveRun =
  (run: WorkflowRunPayload) =>
  (dispatch: Dispatch): WorkflowRun => {
    const steps = Object.entries(run.nodeStates ?? {})
    const made = steps.flatMap(([, { artifacts = [] }]) => artifacts)
    dispatch(stepArtifactsReceived(made))
    return {
      ...run,
      nodeStates: Object.fromEntries(
        steps.map(([nodeId, { artifacts, ...step }]) => [
          nodeId,
          { ...step, artifactIds: idsOf(artifacts) },
        ])
      ),
    }
  }

/** The same for a step that has just ended. */
export const receiveCompletedStep =
  ({ metadata, ...step }: StepCompletedEvent) =>
  (dispatch: Dispatch) => {
    if (metadata) dispatch(stepArtifactsReceived(metadata.artifacts))
    dispatch(
      stepCompleted({
        ...step,
        metadata: metadata && {
          ...metadata,
          artifactIds: idsOf(metadata.artifacts),
        },
      })
    )
  }
