import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/redux/store'
import {
  loadSelectedFilesFromIds,
  loadSelectedLibrariesFromIds,
} from '@/redux/conversationSlice'
import { selectLibraries, selectLibrariesLoaded } from '@/redux/librarySlice'
import { getSharedLibraries } from '@/redux/asyncThunks/library'
import { useOwnerFiles } from './useOwnerFiles'
import type { Conversation } from '@/redux/types/conversation'

/**
 * Resolves the effective file owner for a conversation.
 *
 * For forked conversations: fileOwnerId (original owner whose files are shared)
 * For shared/library conversations: ownerUserId (the publisher)
 */
export function getConversationFileOwnerId(
  conversation: Conversation | null
): number | null | undefined {
  return conversation?.fileOwnerId || conversation?.ownerUserId
}

interface UseConversationFilesResult {
  /** All files available for selection (user's + owner's, deduplicated) */
  allFiles: ReturnType<typeof useOwnerFiles>['allFiles']
  /** Owner-only files */
  ownerFiles: ReturnType<typeof useOwnerFiles>['ownerFiles']
  /** Whether owner files are still loading */
  isLoading: boolean
}

/**
 * Hook that handles the full file resolution flow for a conversation:
 * 1. Derives the effective file owner ID
 * 2. Fetches and merges owner files via useOwnerFiles
 * 3. Dispatches loadSelectedFilesFromIds once files are ready
 */
export function useConversationFiles(
  conversation: Conversation | null
): UseConversationFilesResult {
  const dispatch = useDispatch<AppDispatch>()
  const files = useSelector((state: RootState) => state.files.files)
  const libraries = useSelector(selectLibraries)
  const librariesLoaded = useSelector(selectLibrariesLoaded)

  const effectiveOwnerId = getConversationFileOwnerId(conversation)
  const { allFiles, ownerFiles, isLoading } = useOwnerFiles(
    files,
    effectiveOwnerId,
    conversation?.conversationId
  )

  useEffect(() => {
    if (conversation && allFiles.length > 0 && !isLoading) {
      dispatch(
        loadSelectedFilesFromIds({
          files: allFiles,
          selectedFileIds: conversation.selectedFileIds || [],
          selectedEmbeddingIds: conversation.selectedEmbeddingIds || [],
          selectedMediaIds: conversation.selectedMediaIds || [],
        })
      )
    }
    // Hydrate on conversation/catalog readiness; later metadata updates must not overwrite local picks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.conversationId, allFiles, isLoading, dispatch])

  // Re-hydrate selected shared libraries once the catalog is available.
  useEffect(() => {
    if (!librariesLoaded) {
      dispatch(getSharedLibraries())
      return
    }
    if (conversation) {
      dispatch(
        loadSelectedLibrariesFromIds({
          libraries,
          selectedLibraryIds: conversation.selectedLibraryIds || [],
        })
      )
    }
    // Hydrate libraries on entry/readiness, preserving local selection edits afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.conversationId, librariesLoaded, libraries, dispatch])

  return { allFiles, ownerFiles, isLoading }
}
