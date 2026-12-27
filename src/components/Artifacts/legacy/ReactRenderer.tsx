import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { SandpackPreview, SandpackProvider } from '@codesandbox/sandpack-react'
import { selectResolvedMode } from '@/redux/themeSlice'
import { isTypeScript } from '@/utils/languages'
import type { ViewerProps } from './types'

const FULL_HEIGHT = { height: '100%' }
const SETUP = { dependencies: { 'lucide-react': '^0.300.0' } }
const OPTIONS = { externalResources: ['https://cdn.tailwindcss.com'] }

/** Runs a component in a frame of codesandbox.io. */
const ReactRenderer = ({ artifact: { content, language } }: ViewerProps) => {
  const mode = useSelector(selectResolvedMode)
  const isTyped = isTypeScript(language)
  // New files make Sandpack start the component over.
  const files = useMemo(
    () => ({ [isTyped ? '/App.tsx' : '/App.js']: content }),
    [isTyped, content]
  )

  return (
    <SandpackProvider
      template={isTyped ? 'react-ts' : 'react'}
      theme={mode}
      files={files}
      customSetup={SETUP}
      options={OPTIONS}
      style={FULL_HEIGHT}
    >
      <SandpackPreview
        showNavigator={false}
        showOpenInCodeSandbox={false}
        showRefreshButton={false}
        style={FULL_HEIGHT}
      />
    </SandpackProvider>
  )
}

export default ReactRenderer
