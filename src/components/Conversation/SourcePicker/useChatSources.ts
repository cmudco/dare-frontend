import { useMemo } from 'react'
import { updateConversation } from '@/redux/asyncThunks/conversation'
import {
  selectSelectedPickerEntry,
  selectSourceIds,
  updateSearchSettings,
  updateSources,
} from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type {
  Conversation,
  SearchSettings,
  SourceIds,
} from '@/redux/types/conversation'
import { RagMode } from '@/utils/constants/conversation'
import { automaticUse, fileSource, mediaSource } from './pickerSources'
import type { PickerSource, SourceKind, SourceUse, UsedSource } from './types'
import type { SourceCatalog } from './useSourceCatalog'

const NOTHING_PICKED: SourceIds = {
  selectedFileIds: [],
  selectedEmbeddingIds: [],
  selectedMediaIds: [],
  selectedFolderIds: [],
  selectedReadFolderIds: [],
  selectedLibraryIds: [],
  selectedGraphIds: [],
}

const placeId = (ids: number[], id: number, picked: boolean) => {
  const others = ids.filter((item) => item !== id)
  return picked ? [...others, id] : others
}

/** The open chat's picked sources and search settings, and how to change them. */
export const useChatSources = ({
  sources,
  allFiles,
  filesById,
  ownerFileIds,
}: SourceCatalog) => {
  const dispatch = useAppDispatch()
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const selectedFiles = useAppSelector(
    (state) => state.conversation.selectedFiles
  )
  const selectedEmbeddings = useAppSelector(
    (state) => state.conversation.selectedEmbeddings
  )
  const selectedMediaFiles = useAppSelector(
    (state) => state.conversation.selectedMediaFiles
  )
  const libraries = useAppSelector((state) => state.library.libraries)
  const modelLimit =
    useAppSelector(selectSelectedPickerEntry)?.maxInputTokens ?? Infinity
  const {
    selectedFileIds,
    selectedEmbeddingIds,
    selectedMediaIds,
    selectedFolderIds,
    selectedReadFolderIds,
    selectedLibraryIds,
    selectedGraphIds,
  } = useAppSelector(selectSourceIds)

  const used = useMemo((): UsedSource[] => {
    const read = new Set(selectedFiles.map((file) => file.id))
    const pickedRows = (kind: SourceKind, ids: number[], use: SourceUse) =>
      ids.flatMap((id) => {
        const source = sources.find((item) => item.key === `${kind}-${id}`)
        return source ? [{ source, use }] : []
      })
    const current = (id: number) => filesById.get(id)
    return [
      ...pickedRows('folder', selectedFolderIds, 'search'),
      ...pickedRows('graph', selectedGraphIds, 'search'),
      ...pickedRows('library', selectedLibraryIds, 'search'),
      ...selectedEmbeddings
        // Chats from before the two sections could hold a file in both.
        .filter((file) => !read.has(file.id))
        .map((file) => ({
          source: fileSource(
            current(file.id) ?? file,
            ownerFileIds.has(file.id)
          ),
          use: 'search' as const,
        })),
      ...pickedRows('folder', selectedReadFolderIds, 'read'),
      ...selectedFiles.map((file) => ({
        source: fileSource(current(file.id) ?? file, ownerFileIds.has(file.id)),
        use: 'read' as const,
      })),
      ...selectedMediaFiles.map((file) => ({
        source: mediaSource(
          current(file.id) ?? file,
          ownerFileIds.has(file.id)
        ),
        use: 'read' as const,
      })),
    ]
  }, [
    sources,
    filesById,
    ownerFileIds,
    selectedFiles,
    selectedEmbeddings,
    selectedMediaFiles,
    selectedFolderIds,
    selectedReadFolderIds,
    selectedLibraryIds,
    selectedGraphIds,
  ])

  const save = (updates: Partial<Conversation>) => {
    // A shared chat keeps its owner's choices until it is copied.
    if (!conversation || conversation.isOwner === false) return
    dispatch(
      updateConversation({
        conversationId: conversation.conversationId,
        updates,
      })
    )
  }

  const change = (
    picked: SourceIds,
    settings: Partial<SearchSettings> = {}
  ) => {
    dispatch(updateSources({ picked, files: allFiles, libraries }))
    dispatch(updateSearchSettings(settings))
    save({ ...picked, ...settings })
  }

  const setSettings = (settings: Partial<SearchSettings>) => {
    dispatch(updateSearchSettings(settings))
    save(settings)
  }

  /** Put a source in a section, or take it out of the chat with null. */
  const setUse = ({ kind, id }: PickerSource, use: SourceUse | null) => {
    switch (kind) {
      case 'folder':
        return change({
          selectedFolderIds: placeId(selectedFolderIds, id, use === 'search'),
          selectedReadFolderIds: placeId(
            selectedReadFolderIds,
            id,
            use === 'read'
          ),
        })
      case 'graph': {
        const graphIds = placeId(selectedGraphIds, id, use !== null)
        const wasGraphMode = conversation?.ragMode === RagMode.GRAPH
        return change(
          { selectedGraphIds: graphIds },
          use !== null
            ? { ragMode: RagMode.GRAPH }
            : wasGraphMode && graphIds.length === 0
              ? { ragMode: RagMode.ADVANCED }
              : {}
        )
      }
      case 'library':
        return change({
          selectedLibraryIds: placeId(selectedLibraryIds, id, use !== null),
        })
      case 'media':
        return change({
          selectedMediaIds: placeId(selectedMediaIds, id, use !== null),
        })
      case 'file':
        return change({
          selectedEmbeddingIds: placeId(
            selectedEmbeddingIds,
            id,
            use === 'search'
          ),
          selectedFileIds: placeId(selectedFileIds, id, use === 'read'),
        })
    }
  }

  const readTokens = used.reduce(
    (sum, { source, use }) => sum + (use === 'read' ? (source.tokens ?? 0) : 0),
    0
  )
  const usedKeys = new Set(used.map(({ source }) => source.key))

  const toggle = (source: PickerSource) =>
    setUse(
      source,
      usedKeys.has(source.key)
        ? null
        : automaticUse(source, readTokens, modelLimit)
    )

  const clear = () =>
    change(
      NOTHING_PICKED,
      conversation?.ragMode === RagMode.GRAPH
        ? { ragMode: RagMode.ADVANCED }
        : {}
    )

  return { used, usedKeys, toggle, setUse, clear, setSettings }
}
