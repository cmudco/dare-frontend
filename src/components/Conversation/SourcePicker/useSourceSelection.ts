import { useCallback, useEffect, useState } from 'react'
import type { UnknownAction } from '@reduxjs/toolkit'
import { updateConversationSelectedIds } from '@/redux/asyncThunks/conversation'
import {
  updateSelectedEmbeddings,
  updateSelectedFiles,
  updateSelectedFolders,
  updateSelectedGraphIds,
  updateSelectedLibraries,
  updateSelectedMediaFiles,
  updateSelectedTags,
} from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { MyFile, MyFolder } from '@/redux/types/files'
import type { SharedLibrary } from '@/redux/types/library'
import type { Tag } from '@/redux/types/tags'
import { useDebounce } from '@/utils/debounce'

import { toggleById } from './pickerUtils'

const useSourceSelection = () => {
  const dispatch = useAppDispatch()
  const selectedFiles = useAppSelector(
    (state) => state.conversation.selectedFiles
  )
  const selectedEmbeddings = useAppSelector(
    (state) => state.conversation.selectedEmbeddings
  )
  const selectedMediaFiles = useAppSelector(
    (state) => state.conversation.selectedMediaFiles
  )
  const selectedTags = useAppSelector(
    (state) => state.conversation.selectedTags
  )
  const selectedFolders = useAppSelector(
    (state) => state.conversation.selectedFolders
  )
  const selectedLibraries = useAppSelector(
    (state) => state.conversation.selectedLibraries
  )
  const selectedGraphIds = useAppSelector(
    (state) => state.conversation.selectedGraphIds
  )
  const activeConversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )

  const [selectionDirty, setSelectionDirty] = useState(false)

  useEffect(() => {
    setSelectionDirty(false)
  }, [activeConversation?.conversationId])

  const saveSelectedIds = useCallback(() => {
    if (!selectionDirty) {
      return
    }

    // Only save selected IDs if user owns the conversation
    // Skip for shared conversations viewed from library (before forking)
    if (activeConversation && activeConversation.isOwner !== false) {
      const selectedFileIds = selectedFiles.map((file) => file.id)
      const selectedEmbeddingIds = selectedEmbeddings.map((file) => file.id)
      const selectedMediaIds = selectedMediaFiles.map((file) => file.id)
      const selectedLibraryIds = selectedLibraries.map((library) => library.id)

      dispatch(
        updateConversationSelectedIds({
          conversationId: activeConversation.conversationId,
          selectedFileIds,
          selectedEmbeddingIds,
          selectedMediaIds,
          selectedLibraryIds,
          selectedGraphIds,
        })
      )
    }
  }, [
    dispatch,
    activeConversation,
    selectedFiles,
    selectedEmbeddings,
    selectedMediaFiles,
    selectedLibraries,
    selectedGraphIds,
    selectionDirty,
  ])

  useDebounce(saveSelectedIds, 1000, [
    selectedFiles,
    selectedEmbeddings,
    selectedMediaFiles,
    selectedLibraries,
    selectedGraphIds,
    selectionDirty,
    activeConversation?.conversationId,
  ])

  const updateSelection = (action: UnknownAction) => {
    setSelectionDirty(true)
    dispatch(action)
  }

  const handleToggleFile = (file: MyFile) =>
    updateSelection(updateSelectedFiles(toggleById(selectedFiles, file)))

  const handleToggleEmbedding = (file: MyFile) =>
    updateSelection(
      updateSelectedEmbeddings(toggleById(selectedEmbeddings, file))
    )

  const handleToggleMedia = (file: MyFile) =>
    updateSelection(
      updateSelectedMediaFiles(toggleById(selectedMediaFiles, file))
    )

  const handleToggleTag = (tag: Tag) =>
    updateSelection(updateSelectedTags(toggleById(selectedTags, tag)))

  const handleToggleFolder = (folder: MyFolder) =>
    updateSelection(updateSelectedFolders(toggleById(selectedFolders, folder)))

  const handleToggleLibrary = (library: SharedLibrary) =>
    updateSelection(
      updateSelectedLibraries(toggleById(selectedLibraries, library))
    )

  const clearSelections = () => {
    updateSelection(updateSelectedFiles([]))
    updateSelection(updateSelectedEmbeddings([]))
    updateSelection(updateSelectedMediaFiles([]))
    updateSelection(updateSelectedTags([]))
    updateSelection(updateSelectedFolders([]))
    updateSelection(updateSelectedLibraries([]))
    updateSelection(updateSelectedGraphIds([]))
  }

  const totalSelected =
    selectedEmbeddings.length +
    selectedFiles.length +
    selectedMediaFiles.length +
    selectedTags.length +
    selectedFolders.length +
    selectedLibraries.length

  return {
    selectedFiles,
    selectedEmbeddings,
    selectedMediaFiles,
    selectedTags,
    selectedFolders,
    selectedLibraries,
    selectedGraphIds,
    totalSelected,
    updateSelection,
    handleToggleFile,
    handleToggleEmbedding,
    handleToggleMedia,
    handleToggleTag,
    handleToggleFolder,
    handleToggleLibrary,
    clearSelections,
  }
}

export default useSourceSelection
