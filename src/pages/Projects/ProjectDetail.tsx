import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MoreHorizontal, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import FileStatusPoller from '@/components/FileManager/FileStatusPoller'
import UploadFailureNotice, {
  type UploadFailure,
} from '@/components/FileManager/UploadFailureNotice'
import AddChatsDialog from '@/components/Projects/AddChatsDialog'
import DeleteProjectDialog from '@/components/Projects/DeleteProjectDialog'
import PinWorkflowsDialog from '@/components/Projects/PinWorkflowsDialog'
import ProjectChatList from '@/components/Projects/ProjectChatList'
import ProjectComposer from '@/components/Projects/ProjectComposer'
import ProjectIcon from '@/components/Projects/ProjectIcon'
import ProjectSettingsDialog, {
  type ProjectSettingsSection,
} from '@/components/Projects/ProjectSettingsDialog'
import ProjectSettingsRail from '@/components/Projects/ProjectSettingsRail'
import ProjectSourceList from '@/components/Projects/ProjectSourceList'
import ProjectSourcesDialog from '@/components/Projects/ProjectSourcesDialog'
import {
  projectSourceCount,
  projectUploadProblem,
} from '@/components/Projects/projectSources'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { useProjects } from '@/hooks/useProjects'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  createConversation,
  getAvailableModels,
  getConversations,
} from '@/redux/asyncThunks/conversation'
import { getFiles, getFolders, uploadNewFile } from '@/redux/asyncThunks/file'
import { getSharedLibraries } from '@/redux/asyncThunks/library'
import { getPrompts } from '@/redux/asyncThunks/prompt'
import {
  fetchProjectChats,
  fetchProjects,
  deleteProject,
  moveConversationsToProject,
  updateProject,
} from '@/redux/asyncThunks/project'
import { getWorkflows } from '@/redux/asyncThunks/workflow'
import {
  resetConversation,
  saveDraftForConversation,
  updateActiveConversation,
  updateSelectedTags,
} from '@/redux/conversationSlice'
import { selectLibrariesLoaded } from '@/redux/librarySlice'
import { selectProjectById, selectProjectChats } from '@/redux/projectSlice'
import type { Conversation } from '@/redux/types/conversation'
import type { ProjectUpdate } from '@/redux/types/project'
import { countFiles, notUploadedMessage } from '@/utils/files'
import { toast } from '@/utils/toast'
import { useProjectSharing } from '@/hooks/useProjectSharing'

enum ProjectTab {
  CHATS = 'chats',
  SOURCES = 'sources',
}

enum ChatSort {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  TITLE = 'title',
}

const NO_CHATS: Conversation[] = []

const sortChats = (conversations: Conversation[], sort: ChatSort) =>
  [...conversations].sort((a, b) => {
    if (sort === ChatSort.TITLE) {
      return (a.title || '').localeCompare(b.title || '')
    }
    const delta =
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    return sort === ChatSort.NEWEST ? delta : -delta
  })

const ProjectPage = ({ projectId }: { projectId: number }) => {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const enableRag = useFeatureFlag('enableRag', true)
  const { status } = useProjects()
  const project = useAppSelector((state) => selectProjectById(state, projectId))
  const projectChats = useAppSelector((state) =>
    selectProjectChats(state, projectId)
  )
  const conversations = projectChats?.conversations ?? NO_CHATS
  const chatsStatus = projectChats?.status ?? 'idle'
  const librariesLoaded = useAppSelector(selectLibrariesLoaded)
  const modelCatalogStatus = useAppSelector(
    (state) => state.conversation.modelCatalogStatus
  )

  const [tab, setTab] = useState(ProjectTab.CHATS)
  const [chatSort, setChatSort] = useState(ChatSort.NEWEST)
  const [uploading, setUploading] = useState(false)
  const [uploadFailure, setUploadFailure] = useState<UploadFailure | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { share, copy } = useProjectSharing()
  const [settingsSection, setSettingsSection] =
    useState<ProjectSettingsSection>()
  const openSettings = (section?: ProjectSettingsSection) => {
    setSettingsSection(section)
    setSettingsOpen(true)
  }
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [addChatsOpen, setAddChatsOpen] = useState(false)
  const [workflowsOpen, setWorkflowsOpen] = useState(false)

  useEffect(() => {
    dispatch(getConversations())
    dispatch(getFiles())
    dispatch(getFolders())
    dispatch(getPrompts())
    dispatch(getWorkflows())
  }, [dispatch])

  useEffect(() => {
    dispatch(fetchProjectChats(projectId))
  }, [projectId, dispatch])

  useEffect(() => {
    if (!librariesLoaded) dispatch(getSharedLibraries())
  }, [librariesLoaded, dispatch])

  useEffect(() => {
    if (modelCatalogStatus === 'idle') dispatch(getAvailableModels())
  }, [modelCatalogStatus, dispatch])

  const sortedChats = useMemo(
    () => sortChats(conversations, chatSort),
    [conversations, chatSort]
  )

  if (!project) {
    return status === 'succeeded' || status === 'failed' ? (
      <div className='flex h-full flex-col items-center justify-center gap-3 px-6 text-center'>
        <p className='text-sm font-medium'>This project does not exist</p>
        <p className='text-sm text-muted-foreground'>
          It may have been deleted.
        </p>
        <Button variant='outline' size='sm' asChild>
          <Link to='/projects'>Back to projects</Link>
        </Button>
      </div>
    ) : (
      <div className='mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10'>
        <Skeleton className='h-10 w-80' />
        <Skeleton className='h-28 w-full rounded-3xl' />
        <Skeleton className='h-48 w-full rounded-2xl' />
      </div>
    )
  }

  const saveUpdate = async (update: ProjectUpdate) => {
    await dispatch(updateProject({ projectId, update })).unwrap()
  }

  const saveQuietly = (update: ProjectUpdate) => {
    saveUpdate(update).catch(() => toast.error('Could not save that change.'))
  }

  const handleStartChat = async (message: string) => {
    try {
      const conversation = await dispatch(
        createConversation({ project: projectId })
      ).unwrap()
      dispatch(updateSelectedTags([]))
      dispatch(resetConversation())
      // The chat opens with the message as its draft; the user sends it.
      dispatch(
        saveDraftForConversation({
          conversationId: conversation.conversationId,
          text: message,
        })
      )
      dispatch(updateActiveConversation(conversation))
      navigate(`/conversation/${conversation.conversationId}`)
    } catch {
      // The project list loads once per session, so it may be gone already.
      const projects = await dispatch(fetchProjects())
        .unwrap()
        .catch(() => null)
      toast.error(
        projects && !projects.some((p) => p.id === projectId)
          ? 'This project was deleted.'
          : 'Could not start a chat. Try again.'
      )
    }
  }

  const handleUpload = async (files: File[]) => {
    const problems = files.map(projectUploadProblem).filter(Boolean)
    const accepted = files.filter((file) => projectUploadProblem(file) === null)
    if (problems.length) toast.error(problems.join(' '))
    if (!accepted.length) return

    setUploading(true)
    const result = await dispatch(uploadNewFile({ files: accepted, tags: [] }))
    // Rejected only when the session ended, which leaves this page too.
    if (!uploadNewFile.fulfilled.match(result)) return
    const { uploaded, failedPositions, failureReason } = result.payload
    if (failedPositions.length > 0) {
      toast.error(notUploadedMessage(failedPositions.length, accepted.length))
    }
    setUploadFailure(
      failedPositions.length > 0
        ? {
            files: failedPositions.map((position) => accepted[position]),
            uploadedCount: uploaded.length,
            reason: failureReason,
          }
        : null
    )
    if (uploaded.length > 0) {
      await saveUpdate({
        fileIds: [...project.fileIds, ...uploaded.map((file) => file.id)],
      })
        .then(() =>
          toast.success(
            `Added ${uploaded.length} ${uploaded.length === 1 ? 'document' : 'documents'} — processing now`
          )
        )
        .catch(() =>
          toast.error(
            `Uploaded ${countFiles(uploaded.length)}, but could not add them to this project. Use “Choose from your sources”.`
          )
        )
    }
    setUploading(false)
  }

  const moveChats = async (
    conversationIds: string[],
    target: number | null
  ) => {
    const { failedCount } = await dispatch(
      moveConversationsToProject({ conversationIds, projectId: target })
    ).unwrap()
    if (failedCount > 0) {
      throw failedCount === conversationIds.length
        ? 'Could not move the chats. Try again.'
        : `${failedCount} of ${conversationIds.length} chats could not be moved.`
    }
  }

  const handleRemoveChat = (conversation: Conversation) => {
    moveChats([conversation.conversationId], null)
      .then(() => toast.success('Moved back to your conversations'))
      .catch(() => toast.error('Could not remove the chat from the project.'))
  }

  const handleDelete = async (deleteConversations: boolean) => {
    await dispatch(deleteProject({ projectId, deleteConversations })).unwrap()
    toast.success(`Deleted “${project.name}”`)
    navigate('/projects')
  }

  const sourceCount = projectSourceCount(project)
  const chatsLoading =
    (chatsStatus === 'idle' || chatsStatus === 'loading') &&
    conversations.length === 0
  const chatsFailed = chatsStatus === 'failed' && conversations.length === 0

  const tabs = [
    { value: ProjectTab.CHATS, label: 'Chats', count: conversations.length },
    ...(enableRag
      ? [{ value: ProjectTab.SOURCES, label: 'Sources', count: sourceCount }]
      : []),
  ]

  return (
    <div className='h-full overflow-y-auto'>
      <FileStatusPoller />
      <div className='mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-16 sm:px-6 sm:pt-8 xl:grid-cols-[minmax(0,1fr)_320px]'>
        <div className='mx-auto w-full max-w-3xl min-w-0'>
          <nav
            aria-label='Breadcrumb'
            className='mb-4 text-sm text-muted-foreground'
          >
            <Link to='/projects' className='hover:text-foreground'>
              Projects
            </Link>
          </nav>

          <header className='mb-6 flex items-start justify-between gap-4'>
            <div className='flex min-w-0 items-center gap-3'>
              <ProjectIcon icon={project.icon} tile className='h-11 w-11' />
              <div className='min-w-0'>
                <h1 className='line-clamp-2 text-2xl font-semibold tracking-tight break-words sm:text-3xl'>
                  {project.name}
                </h1>
                {project.description && (
                  <p className='truncate text-sm text-muted-foreground'>
                    {project.description}
                  </p>
                )}
              </div>
            </div>
            <div
              className='flex shrink-0 items-center gap-2'
              data-tour='project-actions'
            >
              <Button
                variant='outline'
                className='rounded-full'
                aria-label='Project settings'
                onClick={() => openSettings()}
              >
                <Settings2 className='h-4 w-4' />
                <span className='hidden sm:inline'>Settings</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='outline'
                    size='icon'
                    className='rounded-full'
                    aria-label='More project actions'
                  >
                    <MoreHorizontal className='h-4 w-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuItem onSelect={() => setAddChatsOpen(true)}>
                    Add existing chats
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setWorkflowsOpen(true)}>
                    Pin workflows
                  </DropdownMenuItem>
                  {!project.isForked && (
                    <DropdownMenuItem onSelect={() => share(project)}>
                      Share
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => copy(project.id)}>
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className='text-destructive focus:text-destructive'
                    onSelect={() => setDeleteOpen(true)}
                  >
                    Delete project
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <div data-tour='project-composer'>
            <ProjectComposer project={project} onStart={handleStartChat} />
          </div>

          <div className='mt-8 mb-2 flex items-center justify-between gap-3'>
            <div
              role='tablist'
              aria-label='Project content'
              className='flex gap-1'
              data-tour='project-tabs'
            >
              {tabs.map(({ value, label, count }) => (
                <button
                  key={value}
                  role='tab'
                  id={`project-tab-${value}`}
                  aria-selected={tab === value}
                  aria-controls={`project-panel-${value}`}
                  onClick={() => setTab(value)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-sm transition-colors',
                    tab === value
                      ? 'bg-accent font-medium text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {label}
                  <span className='ml-1.5 text-xs text-muted-foreground tabular-nums'>
                    {count}
                  </span>
                </button>
              ))}
            </div>
            {tab === ProjectTab.CHATS && conversations.length > 1 && (
              <Select
                value={chatSort}
                onValueChange={(value) =>
                  setChatSort(
                    Object.values(ChatSort).find((sort) => sort === value) ??
                      ChatSort.NEWEST
                  )
                }
              >
                <SelectTrigger
                  aria-label='Sort chats'
                  className='h-8 w-auto gap-1 rounded-full border-none bg-transparent text-sm text-muted-foreground shadow-none hover:text-foreground'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align='end'>
                  <SelectItem value={ChatSort.NEWEST}>Newest</SelectItem>
                  <SelectItem value={ChatSort.OLDEST}>Oldest</SelectItem>
                  <SelectItem value={ChatSort.TITLE}>Title</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div
            role='tabpanel'
            id={`project-panel-${tab}`}
            aria-labelledby={`project-tab-${tab}`}
          >
            {tab === ProjectTab.CHATS ? (
              chatsLoading ? (
                <div className='flex flex-col gap-2 pt-2'>
                  {[0, 1, 2].map((key) => (
                    <Skeleton key={key} className='h-14 rounded-xl' />
                  ))}
                </div>
              ) : chatsFailed ? (
                <div className='flex flex-col items-start gap-3 px-3 pt-6'>
                  <p className='text-sm text-muted-foreground'>
                    Could not load this project's chats.
                  </p>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => dispatch(fetchProjectChats(projectId))}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <>
                  <ProjectChatList
                    conversations={sortedChats}
                    onOpen={(conversation) => {
                      dispatch(updateActiveConversation(conversation))
                      navigate(`/conversation/${conversation.conversationId}`)
                    }}
                    onRemove={handleRemoveChat}
                    onAddExisting={() => setAddChatsOpen(true)}
                  />
                  {conversations.length === 0 && (
                    <p className='px-3 pt-6 text-sm text-muted-foreground'>
                      Chats you start above appear here, using this project's
                      instructions and sources.
                    </p>
                  )}
                </>
              )
            ) : (
              <div className='space-y-4'>
                {uploadFailure && (
                  <UploadFailureNotice failure={uploadFailure}>
                    <Button
                      size='sm'
                      variant='outline'
                      disabled={uploading}
                      onClick={() => handleUpload(uploadFailure.files)}
                    >
                      {uploading
                        ? 'Uploading…'
                        : `Retry ${countFiles(uploadFailure.files.length)}`}
                    </Button>
                  </UploadFailureNotice>
                )}
                <ProjectSourceList
                  project={project}
                  uploading={uploading}
                  onUpload={handleUpload}
                  onChooseExisting={() => setSourcesOpen(true)}
                  onRemove={saveQuietly}
                />
              </div>
            )}
          </div>
        </div>

        <div className='mx-auto w-full max-w-3xl min-w-0 xl:max-w-none'>
          <div className='xl:sticky xl:top-8' data-tour='project-settings-rail'>
            <ProjectSettingsRail
              project={project}
              onEditSettings={openSettings}
              onPinWorkflows={() => setWorkflowsOpen(true)}
              onUnpinWorkflow={(workflowId) =>
                saveQuietly({
                  workflowIds: project.workflowIds.filter(
                    (id) => id !== workflowId
                  ),
                })
              }
            />
          </div>
        </div>
      </div>

      <ProjectSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        section={settingsSection}
        project={project}
        onSave={saveUpdate}
        onDelete={() => {
          setSettingsOpen(false)
          setDeleteOpen(true)
        }}
      />
      <DeleteProjectDialog
        open={deleteOpen}
        project={project}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
      />
      <ProjectSourcesDialog
        open={sourcesOpen}
        onOpenChange={setSourcesOpen}
        project={project}
        onSave={saveUpdate}
      />
      <PinWorkflowsDialog
        open={workflowsOpen}
        onOpenChange={setWorkflowsOpen}
        pinnedIds={project.workflowIds}
        onSave={(workflowIds) => saveUpdate({ workflowIds })}
      />
      <AddChatsDialog
        open={addChatsOpen}
        onOpenChange={setAddChatsOpen}
        projectName={project.name}
        onAdd={(conversationIds) => moveChats(conversationIds, projectId)}
      />
    </div>
  )
}

// Keyed, so opening another project starts afresh: a failed upload, an open
// dialog or a tab never carries over to it.
const ProjectDetail = () => {
  const { projectId } = useParams<{ projectId: string }>()
  return <ProjectPage key={projectId} projectId={Number(projectId)} />
}

export default ProjectDetail
