import { useMemo } from 'react'
import { useAppSelector } from '@/redux/hooks'
import { selectProjectById } from '@/redux/projectSlice'

/** The rows a project chat starts with, or null when nothing narrows the list. */
export const useProjectScope = () => {
  const project = useAppSelector((state) =>
    selectProjectById(state, state.conversation.activeConversation?.project)
  )
  const folders = useAppSelector((state) => state.files.folders)

  return useMemo(() => {
    if (!project) return null
    const { fileIds, folderIds, libraryIds } = project
    if (fileIds.length + folderIds.length + libraryIds.length === 0) return null
    const folderFileIds = folders
      .filter((folder) => folderIds.includes(folder.id))
      .flatMap((folder) => folder.files.map((file) => file.id))
    return {
      name: project.name,
      keys: new Set([
        ...[...fileIds, ...folderFileIds].map((id) => `file-${id}`),
        ...folderIds.map((id) => `folder-${id}`),
        ...libraryIds.map((id) => `library-${id}`),
      ]),
    }
  }, [project, folders])
}
