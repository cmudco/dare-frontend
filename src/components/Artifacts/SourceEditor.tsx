import { useMemo, useState } from 'react'
import { EditorView } from '@codemirror/view'
import {
  SandpackCodeEditor,
  SandpackProvider,
} from '@codesandbox/sandpack-react'
import ArtifactCodeRunner from '@/components/CodeRunner/ArtifactCodeRunner'
import { Button } from '@/components/ui/button'
import { changeSource, discardChanges } from '@/redux/artifactSlice'
import { saveArtifactContent } from '@/redux/asyncThunks/artifact'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectResolvedMode } from '@/redux/themeSlice'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { runnerFor } from '@/utils/codeRunner/protocol'
import { toast } from '@/utils/toast'
import { AS_TYPED, EXTRA_EDITOR_LANGUAGES } from './editorLanguages'
import { traitsOf } from './kinds'

// Sandpack's own styles outrank Tailwind's.
const REST_OF_PANEL = { flex: 1, minHeight: 0 }
const FULL_HEIGHT = { height: '100%' }

/** The source of a version, to be changed by hand. */
const SourceEditor = ({ artifact }: { artifact: LoadedArtifact }) => {
  const dispatch = useAppDispatch()
  const mode = useAppSelector(selectResolvedMode)
  const unsaved = useAppSelector((state) => state.artifact.unsaved[artifact.id])
  const isSaving = useAppSelector((state) =>
    state.artifact.savingIds.includes(artifact.id)
  )
  const hasChanges = unsaved !== undefined
  const code = unsaved?.content ?? artifact.content
  const runner = runnerFor(artifact.language ?? '')

  const file = `/source.${traitsOf(artifact.kind).source?.(artifact.language)}`
  // New files make Sandpack start over, so it keeps those it started with.
  const [files] = useState({ [file]: code })
  const extensions = useMemo(
    () => [
      ...AS_TYPED,
      EditorView.updateListener.of(({ docChanged, state }) => {
        if (!docChanged) return
        const content = state.doc.toString()
        dispatch(changeSource({ artifactId: artifact.id, content }))
      }),
    ],
    [dispatch, artifact.id]
  )

  const save = async () => {
    const result = await dispatch(
      saveArtifactContent({ artifactId: artifact.id, content: code })
    )
    if (saveArtifactContent.rejected.match(result))
      toast.error(result.payload ?? "Couldn't save your changes.")
  }

  return (
    <div className='flex h-full flex-col'>
      <div className='flex items-center gap-1.5 border-b border-border px-4 py-2'>
        <p
          role='status'
          className='min-w-0 flex-1 text-xs text-muted-foreground'
        >
          {hasChanges
            ? 'Your changes are not saved yet'
            : 'Saving makes a new version'}
        </p>
        <Button
          variant='ghost'
          size='sm'
          className='h-8 text-xs'
          disabled={isSaving}
          onClick={() => dispatch(discardChanges(artifact.id))}
        >
          {hasChanges ? 'Discard changes' : 'Cancel'}
        </Button>
        <Button
          size='sm'
          className='h-8 text-xs'
          disabled={!hasChanges || isSaving}
          onClick={save}
        >
          Save
        </Button>
      </div>
      <SandpackProvider
        template='static'
        theme={mode}
        files={files}
        options={{ activeFile: file, visibleFiles: [file] }}
        style={REST_OF_PANEL}
      >
        <SandpackCodeEditor
          showLineNumbers
          showTabs={false}
          readOnly={isSaving}
          showReadOnly={false}
          additionalLanguages={EXTRA_EDITOR_LANGUAGES}
          extensions={extensions}
          style={FULL_HEIGHT}
        />
      </SandpackProvider>
      {runner && <ArtifactCodeRunner runner={runner} code={code} />}
    </div>
  )
}

export default SourceEditor
