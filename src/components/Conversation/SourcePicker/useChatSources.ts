import { useMemo } from 'react'
import { updateConversation } from '@/redux/asyncThunks/conversation'
import {
  selectSelectedPickerEntry,
  selectSourceSelection,
  selectedSourceIds,
  updateSearchSettings,
  updateSources,
} from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type {
  Conversation,
  SearchSettings,
  SourceSelection,
} from '@/redux/types/conversation'
import { RagMode } from '@/utils/constants/conversation'
import { automaticUse, fileSource, mediaSource } from './pickerSources'
import type { PickerSource, SourceKind, SourceUse, UsedSource } from './types'
import type { SourceCatalog } from './useSourceCatalog'

const NOTHING_PICKED: SourceSelection = {
  selectedFiles: [],
  selectedEmbeddings: [],
  selectedMediaFiles: [],
  selectedFolderIds: [],
  selectedReadFolderIds: [],
  selectedLibraries: [],
  selectedGraphIds: [],
}

const placeId = (ids: number[], id: number, picked: boolean) => {
  const others = ids.filter((item) => item !== id)
  return picked ? [...others, id] : others
}

const placeItem = <T extends { id: number }>(
  items: T[],
  item: T,
  picked: boolean
) => {
  const others = items.filter(({ id }) => id !== item.id)
  return picked ? [...others, item] : others
}

/** The open chat's picked sources and search settings, and how to change them. */
export const useChatSources = ({
  sources,
  filesById,
  ownerFileIds,
}: SourceCatalog) => {
  const dispatch = useAppDispatch()
  const selection = useAppSelector(selectSourceSelection)
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const libraries = useAppSelector((state) => state.library.libraries)
  const modelLimit =
    useAppSelector(selectSelectedPickerEntry)?.maxInputTokens ?? Infinity
  const {
    selectedFiles,
    selectedEmbeddings,
    selectedMediaFiles,
    selectedFolderIds,
    selectedReadFolderIds,
    selectedLibraries,
    selectedGraphIds,
  } = selection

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
      ...pickedRows(
        'library',
        selectedLibraries.map((library) => library.id),
        'search'
      ),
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
    selectedLibraries,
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
    picked: Partial<SourceSelection>,
    settings: Partial<SearchSettings> = {}
  ) => {
    dispatch(updateSources(picked))
    dispatch(updateSearchSettings(settings))
    save({ ...selectedSourceIds({ ...selection, ...picked }), ...settings })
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
      case 'library': {
        const library = libraries.find((item) => item.id === id)
        if (!library) return
        return change({
          selectedLibraries: placeItem(
            selectedLibraries,
            library,
            use !== null
          ),
        })
      }
      case 'media': {
        const file =
          filesById.get(id) ?? selectedMediaFiles.find((f) => f.id === id)
        if (!file) return
        return change({
          selectedMediaFiles: placeItem(selectedMediaFiles, file, use !== null),
        })
      }
      case 'file': {
        const file =
          filesById.get(id) ??
          [...selectedFiles, ...selectedEmbeddings].find((f) => f.id === id)
        if (!file) return
        return change({
          selectedEmbeddings: placeItem(
            selectedEmbeddings,
            file,
            use === 'search'
          ),
          selectedFiles: placeItem(selectedFiles, file, use === 'read'),
        })
      }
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
