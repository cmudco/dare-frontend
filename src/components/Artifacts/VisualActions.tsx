import { AppWindow } from 'lucide-react'
import { useQuickMessage } from '@/hooks/useQuickMessage'
import { ArtifactKind } from '@/utils/constants/artifact'
import ActionButton from './ActionButton'
import ImageButton from './ImageButton'
import type { Frame } from './useFrame'

interface VisualActionsProps {
  title: string
  frame: Frame
}

/** Quiet buttons under a visual; a finger cannot hover, so there they stay. */
const VisualActions = ({ title, frame }: VisualActionsProps) => {
  const { send, canMake } = useQuickMessage()

  return (
    <div className='absolute right-4 -bottom-5 z-10 flex justify-end gap-1 opacity-0 transition-opacity group-focus-within/visual:opacity-100 group-hover/visual:opacity-100 motion-reduce:transition-none pointer-coarse:static pointer-coarse:px-4 pointer-coarse:opacity-100'>
      {canMake && (
        <ActionButton
          icon={AppWindow}
          label='Make it a page'
          onClick={() => send(`Make "${title}" a page.`, ArtifactKind.PAGE)}
        />
      )}
      <ImageButton title={title} frame={frame} />
    </div>
  )
}

export default VisualActions
