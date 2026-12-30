import type { KeyboardEvent, PointerEvent } from 'react'
import { LEAST_SHARE, MOST_SHARE } from './usePanelShare'

/** Percent of the width for one press of an arrow key. */
const STEP = 3
const STEPS: Record<string, number> = { ArrowLeft: STEP, ArrowRight: -STEP }

interface PanelResizerProps {
  share: number
  onChange: (share: number) => void
}

/** The left edge of the panel: drag it or use the arrow keys. */
const PanelResizer = ({ share, onChange }: PanelResizerProps) => {
  const drag = ({ currentTarget, pointerId, clientX }: PointerEvent) => {
    const room = currentTarget.parentElement?.parentElement
    if (!room || !currentTarget.hasPointerCapture(pointerId)) return
    const { right, width } = room.getBoundingClientRect()
    onChange((100 * (right - clientX)) / width)
  }
  const press = (event: KeyboardEvent) => {
    if (event.key in STEPS) onChange(share + STEPS[event.key])
  }

  return (
    <div
      role='separator'
      aria-label='Width of the panel'
      aria-orientation='vertical'
      aria-valuenow={Math.round(share)}
      aria-valuemin={LEAST_SHARE}
      aria-valuemax={MOST_SHARE}
      tabIndex={0}
      onPointerDown={({ currentTarget, pointerId }) =>
        currentTarget.setPointerCapture(pointerId)
      }
      onPointerMove={drag}
      onKeyDown={press}
      className='absolute inset-y-0 -left-1 z-10 hidden w-2 cursor-col-resize touch-none outline-none select-none hover:bg-primary/20 focus-visible:bg-primary/40 lg:block'
    />
  )
}

export default PanelResizer
