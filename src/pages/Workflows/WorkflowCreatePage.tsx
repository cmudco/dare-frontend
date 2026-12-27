import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useNavigate } from 'react-router-dom'
import { ReactFlowProvider } from '@xyflow/react'
import WorkflowBuilder from './_builder/WorkflowBuilder'
import BuilderToolbar from './_builder/components/BuilderToolbar'
import { useEffect, useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { serializeWorkflow } from '@/utils/workflowBuilder/serializeWorkflow'
import { createOrUpdateWorkflow } from '@/redux/asyncThunks/workflow'
import { getFiles } from '@/redux/asyncThunks/file'
import { getPrompts } from '@/redux/asyncThunks/prompt'
import { getAvailableModels } from '@/redux/asyncThunks/conversation'
import { toast } from '@/utils/toast'
import { Undo2, Redo2 } from 'lucide-react'
import { WorkflowNodeType } from '@/utils/constants/workflows'
import ToastContainer from '@/components/ui/ToastContainer'

const WorkflowCreatePage = () => {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const nodes = useAppSelector((s) => s.workflowBuilder.builder.nodes)
  const edges = useAppSelector((s) => s.workflowBuilder.builder.edges)
  const savedViewport = useAppSelector(
    (s) => s.workflowBuilder.builder.savedViewport
  )
  const hasAtLeastOneStep = nodes.some((n) => n.type === WorkflowNodeType.Step)
  const history = useAppSelector((s) => s.workflowBuilder.builder.history)
  const canUndo = history.past.length > 0
  const canRedo = history.future.length > 0

  // Undo/Redo handlers
  const handleUndo = useCallback(() => {
    // @ts-expect-error - exposed by WorkflowBuilder
    if (window.__workflowUndo) window.__workflowUndo()
  }, [])

  const handleRedo = useCallback(() => {
    // @ts-expect-error - exposed by WorkflowBuilder
    if (window.__workflowRedo) window.__workflowRedo()
  }, [])

  const handleSave = () => {
    const serializedWorkflow = serializeWorkflow(nodes, edges, savedViewport)
    if (!serializedWorkflow) {
      toast.error('Unable to serialize workflow.')
      return
    }

    // Dispatch save action for new workflow
    dispatch(createOrUpdateWorkflow({ workflowData: serializedWorkflow }))
      .unwrap()
      .then((saved) => {
        const savedId = String(saved.id)
        toast.success('Workflow saved!')
        navigate(`/workflows/${savedId}/edit`)
      })
      .catch(() => {
        toast.error('Failed to save workflow. Please try again.')
      })
  }

  useEffect(() => {
    dispatch(getFiles())
    dispatch(getPrompts())
    dispatch(getAvailableModels())
  }, [dispatch])

  return (
    <div className='relative h-screen w-screen overflow-hidden bg-background'>
      <ToastContainer />
      <ReactFlowProvider>
        <WorkflowBuilder>
          <BuilderToolbar>
            {/* Node/Edge count */}
            <div className='flex items-center gap-2 border-r border-border pr-3 text-xs text-muted-foreground @max-6xl:hidden'>
              <span>{nodes.length} nodes</span>
              <span className='text-border'>|</span>
              <span>{edges.length} edges</span>
            </div>

            {/* Undo/Redo */}
            <div className='flex items-center gap-1 border-r border-border pr-3'>
              <TooltipProvider>
                <Tooltip delayDuration={150}>
                  <TooltipTrigger asChild>
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={handleUndo}
                      disabled={!canUndo}
                      className='h-8 w-8'
                    >
                      <Undo2 className='h-4 w-4' />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Undo (Cmd/Ctrl+Z)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip delayDuration={150}>
                  <TooltipTrigger asChild>
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={handleRedo}
                      disabled={!canRedo}
                      className='h-8 w-8'
                    >
                      <Redo2 className='h-4 w-4' />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Redo (Cmd/Ctrl+Shift+Z)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <TooltipProvider>
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <span>
                    <Button
                      size='sm'
                      onClick={handleSave}
                      className='normal-case'
                      disabled={!hasAtLeastOneStep}
                    >
                      Save
                    </Button>
                  </span>
                </TooltipTrigger>
                {!hasAtLeastOneStep && (
                  <TooltipContent>Add at least one step to save</TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </BuilderToolbar>
        </WorkflowBuilder>
      </ReactFlowProvider>
    </div>
  )
}

export default WorkflowCreatePage
