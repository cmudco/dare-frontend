import { useMemo } from 'react'
import { Excalidraw } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { ViewProps } from './types'

/** Shows a scene, which is JSON with its elements, without tools to change it. */
const ExcalidrawView = ({ artifact }: ViewProps) => {
  const scene = useMemo(
    () => ({
      elements: JSON.parse(artifact.content).elements ?? [],
      appState: { viewModeEnabled: true },
      scrollToContent: true,
    }),
    [artifact.content]
  )

  return (
    <div className='h-full w-full'>
      <Excalidraw initialData={scene} viewModeEnabled />
    </div>
  )
}

export default ExcalidrawView
