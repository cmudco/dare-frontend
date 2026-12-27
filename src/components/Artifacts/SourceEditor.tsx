import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSelector } from 'react-redux'
import {
  SandpackCodeEditor,
  SandpackProvider,
  useSandpack,
} from '@codesandbox/sandpack-react'
import ArtifactCodeRunner from '@/components/CodeRunner/ArtifactCodeRunner'
import { Button } from '@/components/ui/button'
import { setEditing, setHasChanges } from '@/redux/artifactSlice'
import { saveArtifactContent } from '@/redux/asyncThunks/artifact'
import { useAppDispatch } from '@/redux/hooks'
import { selectResolvedMode } from '@/redux/themeSlice'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { runnerFor } from '@/utils/codeRunner/protocol'
import { toast } from '@/utils/toast'
import { AS_TYPED, EXTRA_EDITOR_LANGUAGES } from './editorLanguages'
import { traitsOf } from './kinds'

interface SourceEditorProps {
  artifact: LoadedArtifact
  /** Where the panel has its buttons. */
  actions: HTMLElement
}

const FULL_HEIGHT = { height: '100%' }

const Editor = ({ artifact, actions }: SourceEditorProps) => {
  const dispatch = useAppDispatch()
  const { sandpack } = useSandpack()
  const [isSaving, setIsSaving] = useState(false)
  const { code } = sandpack.files[sandpack.activeFile]
  const hasChanges = code !== artifact.content
  const runner = runnerFor(artifact.language ?? '')

  // As a layout effect it cleans up before the chat does, so that an editor
  // which is gone holds nothing back.
  useLayoutEffect(() => {
    dispatch(setHasChanges(hasChanges))
    return () => {
      dispatch(setHasChanges(false))
    }
  }, [dispatch, hasChanges])

  // The browser asks before it reloads or closes the tab.
  useEffect(() => {
    if (!hasChanges) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [hasChanges])

  const save = async () => {
    setIsSaving(true)
    const result = await dispatch(
      saveArtifactContent({ artifactId: artifact.id, content: code })
    )
    setIsSaving(false)
    if (saveArtifactContent.rejected.match(result))
      toast.error(result.payload ?? "Couldn't save your changes.")
  }

  return (
    <div className='flex h-full flex-col'>
      <div className='min-h-0 flex-1'>
        <SandpackCodeEditor
          showLineNumbers
          showTabs={false}
          readOnly={isSaving}
          showReadOnly={false}
          additionalLanguages={EXTRA_EDITOR_LANGUAGES}
          extensions={AS_TYPED}
          style={FULL_HEIGHT}
        />
      </div>
      {runner && <ArtifactCodeRunner runner={runner} code={code} />}
      {createPortal(
        <>
          <Button
            variant='ghost'
            size='sm'
            className='h-8 text-xs'
            onClick={() => dispatch(setEditing(false))}
          >
            Cancel
          </Button>
          <Button
            size='sm'
            className='h-8 text-xs'
            disabled={!hasChanges || isSaving}
            onClick={save}
          >
            Save
          </Button>
        </>,
        actions
      )}
    </div>
  )
}

/** The source of a version, to be changed by hand. */
const SourceEditor = ({ artifact, actions }: SourceEditorProps) => {
  const mode = useSelector(selectResolvedMode)
  const file = `/source.${traitsOf(artifact.kind).source?.(artifact.language)}`
  // New files make Sandpack start over and forget what was typed.
  const files = useMemo(
    () => ({ [file]: artifact.content }),
    [file, artifact.content]
  )

  return (
    <SandpackProvider
      template='static'
      theme={mode}
      files={files}
      options={{ activeFile: file, visibleFiles: [file] }}
      // Sandpack's own styles outrank Tailwind's.
      style={FULL_HEIGHT}
    >
      <Editor artifact={artifact} actions={actions} />
    </SandpackProvider>
  )
}

export default SourceEditor
