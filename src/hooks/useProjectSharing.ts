import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/redux/hooks'
import { cloneProject } from '@/redux/asyncThunks/project'
import { openSharing } from '@/redux/sharingSlice'
import type { Project } from '@/redux/types/project'
import { ShareableEntityType } from '@/redux/types/sharing'
import { toast } from '@/utils/toast'

/** Share a project, or copy one into the user's account and open the copy. */
export function useProjectSharing() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const share = (project: Project) =>
    dispatch(
      openSharing({
        type: ShareableEntityType.Project,
        id: project.id,
        title: project.name,
        isPublished: project.isPublished,
        canPublish: !project.isForked,
        isForked: project.isForked,
      })
    )

  const copy = async (projectId: number) => {
    try {
      const project = await dispatch(cloneProject(projectId)).unwrap()
      toast.success(`“${project.name}” is now in your projects`)
      navigate(`/projects/${project.id}`)
    } catch (error) {
      toast.error(
        typeof error === 'string' ? error : 'Could not copy the project.'
      )
    }
  }

  return { share, copy }
}
