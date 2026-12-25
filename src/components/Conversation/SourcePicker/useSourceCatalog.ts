import { useEffect, useMemo, useState } from 'react'
import { listGraphsAPI } from '@/api/knowledgeGraph'
import { getConversationFileOwnerId } from '@/hooks/useConversationFiles'
import { useOwnerFiles } from '@/hooks/useOwnerFiles'
import { getSharedLibraries } from '@/redux/asyncThunks/library'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  selectAddedLibraries,
  selectLibrariesLoaded,
} from '@/redux/librarySlice'
import type { KnowledgeGraphSummary } from '@/redux/types/knowledgeGraph'
import { toast } from '@/utils/toast'
import {
  fileSource,
  folderSource,
  graphSource,
  librarySource,
  mediaSource,
} from './pickerSources'

/** Everything the user could pick for this chat, as rows of one list. */
export const useSourceCatalog = () => {
  const dispatch = useAppDispatch()
  const files = useAppSelector((state) => state.files.files)
  const filesStatus = useAppSelector((state) => state.files.filesStatus)
  const folders = useAppSelector((state) => state.files.folders)
  const vectorDb = useAppSelector((state) => state.user.user?.vectorDb)
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const addedLibraries = useAppSelector(selectAddedLibraries)
  const librariesLoaded = useAppSelector(selectLibrariesLoaded)
  const { allFiles, ownerFiles, isLoading } = useOwnerFiles(
    files,
    getConversationFileOwnerId(conversation),
    conversation?.conversationId
  )
  const [graphs, setGraphs] = useState<KnowledgeGraphSummary[] | null>(null)

  useEffect(() => {
    listGraphsAPI()
      .then(setGraphs)
      .catch(() => {
        setGraphs([])
        toast.error("Couldn't load your knowledge graphs.")
      })
  }, [])

  useEffect(() => {
    if (!librariesLoaded) dispatch(getSharedLibraries())
  }, [librariesLoaded, dispatch])

  const filesById = useMemo(
    () => new Map(allFiles.map((file) => [file.id, file])),
    [allFiles]
  )
  const ownerFileIds = useMemo(
    () => new Set(ownerFiles.map((file) => file.id)),
    [ownerFiles]
  )
  const sources = useMemo(
    () => [
      ...allFiles
        // Shared files stay searchable in their owner's vector database.
        .filter(
          (file) =>
            file.isMedia ||
            ownerFileIds.has(file.id) ||
            file.vectorDbSource === vectorDb
        )
        .map((file) =>
          (file.isMedia ? mediaSource : fileSource)(
            file,
            ownerFileIds.has(file.id)
          )
        ),
      ...folders.map((folder) => folderSource(folder, filesById)),
      ...addedLibraries.map(librarySource),
      ...(graphs ?? []).map((graph) => graphSource(graph, filesById)),
    ],
    [
      allFiles,
      ownerFileIds,
      vectorDb,
      folders,
      filesById,
      addedLibraries,
      graphs,
    ]
  )

  return {
    status: isLoading ? 'loading' : filesStatus,
    sources,
    allFiles,
    filesById,
    ownerFileIds,
    loadingGraphs: graphs === null,
  }
}

export type SourceCatalog = ReturnType<typeof useSourceCatalog>
