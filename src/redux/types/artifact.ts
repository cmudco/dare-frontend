import type { UnknownAction } from '@reduxjs/toolkit'
import type { ArtifactKind } from '@/utils/constants/artifact'

/** One version of something made in a chat or a workflow run. */
export interface Artifact {
  id: number
  /** The thing that all its versions belong to. */
  groupId: number
  kind: ArtifactKind
  title: string
  version: number
  createdAt: string
  /** Null in lists for a PDF and for an older version. */
  content: string | null
  /** The language of the code block it was opened from. */
  language: string | null
  /** The reply it was made in. */
  messageId: number | null
  /** How many characters of that reply came before it, if known. */
  position: number | null
  /** Null in a workflow run. */
  conversationId: string | null
}

/** A version saved just now; in a workflow the event also names the step. */
export interface SavedArtifact extends Artifact {
  nodeId?: string
  workflowRunId?: number
}

/** A version whose content is here. */
export interface LoadedArtifact extends Artifact {
  content: string
}

/** What it takes to show or download something, wherever it comes from. */
export type ArtifactSource = Pick<
  LoadedArtifact,
  'kind' | 'title' | 'content' | 'language'
>

/** Opens a code block of a reply as an artifact. */
export interface SnippetArtifactRequest {
  messageId: string
  language: string
  content: string
}

/** Tells the server whether a version ran in the browser. */
export interface ArtifactReport {
  conversationId: string
  artifactId: number
  error: string | null
}

export interface ArtifactState {
  /** Every version this browser has seen, by id. */
  artifacts: Record<number, Artifact>
  /** The chat whose artifacts did not load. */
  failedChatId: string | null
  /** Versions made just now that have not told whether they ran. */
  unreportedIds: number[]
  openArtifactId: number | null
  /** What lies open covers everything else. */
  isFullScreen: boolean
  /** The open version shows its source, to be changed by hand. */
  isEditing: boolean
  /** The source was changed and not saved. */
  hasChanges: boolean
  /** Would lose those changes, so it waits for an answer. */
  heldAction: UnknownAction | null
}
