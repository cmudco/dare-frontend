import { Info } from 'lucide-react'
import { useAppSelector } from '@/redux/hooks'
import { selectProjectById } from '@/redux/projectSlice'
import type { Project } from '@/redux/types/project'

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? '' : 's'}`

const sharedParts = (project: Project) => [
  ...(project.instructions ? ['its instructions'] : []),
  ...(project.fileIds.length > 0
    ? [plural(project.fileIds.length, 'file')]
    : []),
  ...(project.folderIds.length > 0
    ? [`every file in ${plural(project.folderIds.length, 'folder')}`]
    : []),
  ...(project.workflowIds.length > 0
    ? [plural(project.workflowIds.length, 'pinned workflow')]
    : []),
  'its model and settings',
]

const sentenceList = (parts: string[]) =>
  parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
    : parts[0]

interface ProjectShareNoticeProps {
  projectId: number
}

/** Tells the owner exactly what a recipient's copy will contain. */
const ProjectShareNotice = ({ projectId }: ProjectShareNoticeProps) => {
  const project = useAppSelector((state) => selectProjectById(state, projectId))
  if (!project) return null

  return (
    <div
      role='note'
      className='flex gap-3 rounded-lg border border-border bg-muted/30 p-4'
    >
      <Info className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground' />
      <div className='text-sm'>
        <p className='font-medium'>What people you share with can copy</p>
        <p className='mt-1 text-muted-foreground'>
          Anyone you share with, or everyone if you turn that on, gets their own
          copy of {sentenceList(sharedParts(project))}. Share only files you are
          allowed to pass on. Your chats and memory are never shared.
        </p>
      </div>
    </div>
  )
}

export default ProjectShareNotice
