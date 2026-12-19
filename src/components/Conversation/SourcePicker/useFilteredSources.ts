import { useMemo } from 'react'
import type { MyFile, MyFolder } from '@/redux/types/files'
import type { KnowledgeGraphSummary } from '@/redux/types/knowledgeGraph'
import type { SharedLibrary } from '@/redux/types/library'
import type { Tag } from '@/redux/types/tags'
import type { User } from '@/redux/types/user'

import { byReadiness, matchesQuery } from './pickerUtils'

export interface ProjectScope {
  fileIds: Set<number>
  folderIds: Set<number>
  libraryIds: Set<number>
}

interface UseFilteredSourcesOptions {
  searchQuery: string
  user: User | null
  allFiles: MyFile[]
  ownerFiles: MyFile[]
  scope: ProjectScope | null
  tags: Tag[]
  folders: MyFolder[]
  addedLibraries: SharedLibrary[]
  graphs: KnowledgeGraphSummary[] | null
  selectedFiles: MyFile[]
  selectedEmbeddings: MyFile[]
  selectedFolders: MyFolder[]
  selectedLibraries: SharedLibrary[]
}

const useFilteredSources = ({
  searchQuery,
  user,
  allFiles,
  ownerFiles,
  scope,
  tags,
  folders,
  addedLibraries,
  graphs,
  selectedFiles,
  selectedEmbeddings,
  selectedFolders,
  selectedLibraries,
}: UseFilteredSourcesOptions) => {
  const ownerFileIds = useMemo(
    () => new Set(ownerFiles.map((file) => file.id)),
    [ownerFiles]
  )

  const files = useMemo(() => {
    if (!user || user.vectorDb === undefined) {
      return []
    }

    return byReadiness(allFiles).filter((file) => {
      const matchesSearch = matchesQuery(file.name, searchQuery)
      // For owner files, allow all vector DB sources since they're already shared
      const isOwnerFile = ownerFileIds.has(file.id)
      const matchesVectorDb =
        isOwnerFile || file.vectorDbSource === user.vectorDb
      const isNotMedia = !file.isMedia // Exclude media files from document tabs
      const inScope =
        !scope ||
        scope.fileIds.has(file.id) ||
        selectedEmbeddings.some((f) => f.id === file.id) ||
        selectedFiles.some((f) => f.id === file.id)
      return matchesSearch && matchesVectorDb && isNotMedia && inScope
    })
  }, [
    allFiles,
    ownerFileIds,
    searchQuery,
    user,
    scope,
    selectedEmbeddings,
    selectedFiles,
  ])

  const mediaFiles = useMemo(() => {
    return byReadiness(allFiles).filter((file) => {
      const matchesSearch = matchesQuery(file.name, searchQuery)
      return matchesSearch && file.isMedia === true
    })
  }, [allFiles, searchQuery])

  const filteredTags = useMemo(() => {
    return tags.filter((tag) => matchesQuery(tag.label, searchQuery))
  }, [tags, searchQuery])

  const filteredFolders = useMemo(() => {
    return folders.filter(
      (folder) =>
        matchesQuery(folder.name, searchQuery) &&
        (!scope ||
          scope.folderIds.has(folder.id) ||
          selectedFolders.some((f) => f.id === folder.id))
    )
  }, [folders, searchQuery, scope, selectedFolders])

  const libraries = useMemo(() => {
    return addedLibraries.filter(
      (library) =>
        matchesQuery(library.name, searchQuery) &&
        (!scope ||
          scope.libraryIds.has(library.id) ||
          selectedLibraries.some((l) => l.id === library.id))
    )
  }, [addedLibraries, searchQuery, scope, selectedLibraries])

  const filteredGraphs = useMemo(
    () =>
      graphs?.filter((graph) => matchesQuery(graph.name, searchQuery)) ?? null,
    [graphs, searchQuery]
  )

  return {
    files,
    mediaFiles,
    tags: filteredTags,
    folders: filteredFolders,
    libraries,
    graphs: filteredGraphs,
  }
}

export default useFilteredSources
