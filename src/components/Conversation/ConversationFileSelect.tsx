import { MotionConfig } from 'framer-motion'
import React, { useState, useMemo, useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FileIcon, Tag as TagIcon, Folder, Image, Library } from 'lucide-react'
import type { RootState, AppDispatch } from '@/redux/store'
import { setSourcePickerOpen } from '@/redux/conversationSlice'
import {
  selectAddedLibraries,
  selectLibrariesLoaded,
} from '@/redux/librarySlice'
import { getSharedLibraries } from '@/redux/asyncThunks/library'
import { useOwnerFiles } from '@/hooks/useOwnerFiles'
import { getConversationFileOwnerId } from '@/hooks/useConversationFiles'
import { selectProjectById } from '@/redux/projectSlice'

import { Button } from '../ui/button'
import { FolderIcon } from '@heroicons/react/24/outline'
import { Separator } from '../ui/separator'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Tabs, TabsContent } from '../ui/tabs'
import GraphSourceList from './GraphSourceList'
import { FileStatus } from '@/utils/constants/file'
import FileStatusPoller from '@/components/FileManager/FileStatusPoller'
import { isReadableInFull } from '@/utils/files'
import PickerFileRow from './SourcePicker/PickerFileRow'
import PickerFooter from './SourcePicker/PickerFooter'
import PickerSearchBar from './SourcePicker/PickerSearchBar'
import SourceGroupRow from './SourcePicker/SourceGroupRow'
import SourceList from './SourcePicker/SourceList'
import SourceTabsList from './SourcePicker/SourceTabsList'
import type { SourceTab } from './SourcePicker/SourceTabsList'
import useFilteredSources from './SourcePicker/useFilteredSources'
import useGraphSelection from './SourcePicker/useGraphSelection'
import useSourceSelection from './SourcePicker/useSourceSelection'
import type { ProjectScope } from './SourcePicker/useFilteredSources'

const ConversationFileSelect: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const files = useSelector((state: RootState) => state.files.files)
  const folders = useSelector((state: RootState) => state.files.folders)
  const tags = useSelector((state: RootState) => state.tags?.tags || [])
  const addedLibraries = useSelector(selectAddedLibraries)
  const librariesLoaded = useSelector(selectLibrariesLoaded)
  const activeConversation = useSelector(
    (state: RootState) => state.conversation.activeConversation
  )
  const user = useSelector((state: RootState) => state.user.user)
  const project = useSelector((state: RootState) =>
    selectProjectById(state, activeConversation?.project)
  )

  const open = useSelector(
    (state: RootState) => state.conversation.sourcePickerOpen
  )
  const setOpen = useCallback(
    (next: boolean) => dispatch(setSourcePickerOpen(next)),
    [dispatch]
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [showAllSources, setShowAllSources] = useState(false)
  const [activeTab, setActiveTab] = useState<SourceTab>('embeddings')

  const {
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
  } = useSourceSelection()

  useEffect(() => {
    if (open && !librariesLoaded) {
      dispatch(getSharedLibraries())
    }
  }, [open, librariesLoaded, dispatch])

  useEffect(() => {
    setShowAllSources(false)
    setOpen(false)
  }, [activeConversation?.conversationId, setOpen])

  // A project chat lists only the project's sources, plus anything already
  // selected so it can still be unchecked. Media and tags are never scoped.
  const projectScope = useMemo((): ProjectScope | null => {
    if (!project) return null
    const { fileIds, folderIds, libraryIds } = project
    if (fileIds.length + folderIds.length + libraryIds.length === 0) return null
    const fileSet = new Set(fileIds)
    folders
      .filter((folder) => folderIds.includes(folder.id))
      .forEach((folder) => folder.files.forEach((f) => fileSet.add(f.id)))
    return {
      fileIds: fileSet,
      folderIds: new Set(folderIds),
      libraryIds: new Set(libraryIds),
    }
  }, [project, folders])
  const scope = showAllSources ? null : projectScope

  // Fetch and merge owner files for forked or shared conversations
  const effectiveOwnerId = getConversationFileOwnerId(activeConversation)
  const { allFiles, ownerFiles } = useOwnerFiles(files, effectiveOwnerId)

  // Helper to check if a file is from the owner (shared)
  const isOwnerFile = useCallback(
    (fileId: number) => ownerFiles.some((f) => f.id === fileId),
    [ownerFiles]
  )

  const { graphs, selectedGraphs, handleToggleGraph } = useGraphSelection({
    open,
    allFiles,
    selectedEmbeddings,
    selectedGraphIds,
    updateSelection,
  })

  const {
    files: filteredFiles,
    mediaFiles: filteredMediaFiles,
    tags: filteredTags,
    folders: filteredFolders,
    libraries: filteredLibraries,
    graphs: filteredGraphs,
  } = useFilteredSources({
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
  })

  const sourceTabs: { value: SourceTab; label: string; count: number }[] = [
    {
      value: 'embeddings',
      label: 'Embeddings',
      count: selectedEmbeddings.length,
    },
    { value: 'files', label: 'Files', count: selectedFiles.length },
    { value: 'media', label: 'Media', count: selectedMediaFiles.length },
    { value: 'tags', label: 'Tags', count: selectedTags.length },
    { value: 'folders', label: 'Folders', count: selectedFolders.length },
    { value: 'libraries', label: 'Libraries', count: selectedLibraries.length },
    { value: 'graphs', label: 'Graphs', count: selectedGraphs.length },
  ]
  return (
    <div data-tour='file-select' className='left-3 flex h-full items-center'>
      <FileStatusPoller />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant='ghost' className='h-9 w-9 p-0 hover:bg-accent'>
            <FolderIcon className='h-5 w-5 text-muted-foreground transition-colors hover:text-foreground' />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className='w-[min(500px,calc(100vw-2rem))] border border-border bg-popover p-4'
          align='start'
          side='top'
          sideOffset={8}
        >
          <MotionConfig reducedMotion='user'>
            <div className='space-y-4 text-foreground'>
              <PickerSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={`Search ${activeTab}`}
              />

              {projectScope && project && (
                <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
                  <span className='truncate'>
                    {showAllSources
                      ? 'Showing all your sources'
                      : `Showing sources in ${project.name}`}
                  </span>
                  <Button
                    variant='link'
                    size='sm'
                    onClick={() => setShowAllSources((v) => !v)}
                    className='h-auto shrink-0 p-0 text-xs'
                  >
                    {showAllSources ? 'Project only' : 'Show all'}
                  </Button>
                </div>
              )}

              <Tabs
                value={activeTab}
                onValueChange={(value) => setActiveTab(value as SourceTab)}
              >
                <SourceTabsList tabs={sourceTabs} activeTab={activeTab} />

                <TabsContent value='embeddings' className='mt-4'>
                  <p className='mb-2 px-1 text-xs text-muted-foreground'>
                    Searches these files and gives the AI only the most relevant
                    passages.
                  </p>
                  <SourceList
                    isEmpty={filteredFiles.length === 0}
                    emptyMessage='No files found'
                  >
                    {filteredFiles.map((file) => (
                      <PickerFileRow
                        key={file.id}
                        file={file}
                        ready={file.status === FileStatus.PROCESSED}
                        checked={selectedEmbeddings.some(
                          (f) => f.id === file.id
                        )}
                        icon={
                          <FileIcon className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                        }
                        shared={isOwnerFile(file.id)}
                        onToggle={handleToggleEmbedding}
                      />
                    ))}
                  </SourceList>
                </TabsContent>

                <TabsContent value='files' className='mt-4'>
                  <p className='mb-2 px-1 text-xs text-muted-foreground'>
                    Gives the AI the whole file.
                  </p>
                  <SourceList
                    isEmpty={filteredFiles.length === 0}
                    emptyMessage='No files found'
                  >
                    {filteredFiles.map((file) => {
                      const checked = selectedFiles.some(
                        (f) => f.id === file.id
                      )
                      return (
                        <PickerFileRow
                          key={file.id}
                          file={file}
                          ready={isReadableInFull(file)}
                          checked={checked}
                          highlight={checked}
                          icon={
                            <FileIcon className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          }
                          shared={isOwnerFile(file.id)}
                          onToggle={handleToggleFile}
                        />
                      )
                    })}
                  </SourceList>
                </TabsContent>

                <TabsContent value='media' className='mt-4'>
                  <SourceList
                    isEmpty={filteredMediaFiles.length === 0}
                    emptyMessage='No media files found'
                  >
                    {filteredMediaFiles.map((file) => {
                      const checked = selectedMediaFiles.some(
                        (f) => f.id === file.id
                      )
                      return (
                        <PickerFileRow
                          key={file.id}
                          file={file}
                          ready={file.status === FileStatus.PROCESSED}
                          checked={checked}
                          highlight={checked}
                          icon={
                            <Image className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          }
                          shared={isOwnerFile(file.id)}
                          extra={
                            <span className='ml-1 text-xs text-muted-foreground'>
                              ({file.mediaType})
                            </span>
                          }
                          onToggle={handleToggleMedia}
                        />
                      )
                    })}
                  </SourceList>
                </TabsContent>

                <TabsContent value='tags' className='mt-4'>
                  <SourceList
                    isEmpty={filteredTags.length === 0}
                    emptyMessage='No tags found'
                  >
                    {filteredTags.map((tag) => (
                      <SourceGroupRow
                        key={tag.id}
                        icon={
                          <TagIcon className='mr-2 h-4 w-4 text-muted-foreground' />
                        }
                        label={tag.label}
                        meta={<>({tag.fileCount || 0})</>}
                        checked={selectedTags.some((t) => t.id === tag.id)}
                        disabled={!((tag.fileCount || 0) > 0)}
                        onToggle={() => handleToggleTag(tag)}
                      />
                    ))}
                  </SourceList>
                </TabsContent>

                <TabsContent value='folders' className='mt-4'>
                  <SourceList
                    isEmpty={filteredFolders.length === 0}
                    emptyMessage='No folders found'
                  >
                    {filteredFolders.map((folder) => (
                      <SourceGroupRow
                        key={folder.id}
                        icon={
                          <Folder className='mr-2 h-4 w-4 text-muted-foreground' />
                        }
                        label={folder.name}
                        meta={<>({folder.fileCount})</>}
                        checked={selectedFolders.some(
                          (f) => f.id === folder.id
                        )}
                        disabled={!(folder.fileCount > 0)}
                        onToggle={() => handleToggleFolder(folder)}
                      />
                    ))}
                  </SourceList>
                </TabsContent>

                <TabsContent value='libraries' className='mt-4'>
                  <SourceList
                    isEmpty={filteredLibraries.length === 0}
                    emptyMessage='No libraries added yet'
                  >
                    {filteredLibraries.map((library) => (
                      <SourceGroupRow
                        key={library.id}
                        icon={
                          <Library className='mr-2 h-4 w-4 text-muted-foreground' />
                        }
                        label={library.name}
                        meta={library.curator}
                        checked={selectedLibraries.some(
                          (l) => l.id === library.id
                        )}
                        fillLabel
                        onToggle={() => handleToggleLibrary(library)}
                      />
                    ))}
                  </SourceList>
                </TabsContent>

                <TabsContent value='graphs' className='mt-4'>
                  <GraphSourceList
                    graphs={filteredGraphs}
                    selectedIds={
                      new Set(selectedGraphs.map((graph) => graph.id))
                    }
                    onToggle={handleToggleGraph}
                  />
                </TabsContent>
              </Tabs>

              <Separator />

              <PickerFooter
                selectedFiles={selectedFiles}
                selectedEmbeddings={selectedEmbeddings}
                totalSelected={totalSelected}
                onClear={clearSelections}
                onDone={() => setOpen(false)}
              />
            </div>
          </MotionConfig>
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default ConversationFileSelect
