import ArtifactCodeRunner from '@/components/CodeRunner/ArtifactCodeRunner'
import { Button } from '@/components/ui/button'
import { changeSource, discardChanges } from '@/redux/artifactSlice'
import { saveArtifactContent } from '@/redux/asyncThunks/artifact'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { runnerFor } from '@/utils/codeRunner/protocol'
import { toast } from '@/utils/toast'
import CodeEditor from './CodeEditor'

interface SourceEditorProps {
  artifact: LoadedArtifact
  /** What the source is written in, as a file ending. */
  extension: string
}

/** The source of a version, to be changed by hand. */
const SourceEditor = ({ artifact, extension }: SourceEditorProps) => {
  const dispatch = useAppDispatch()
  const unsaved = useAppSelector((state) => state.artifact.unsaved[artifact.id])
  const isSaving = useAppSelector((state) =>
    state.artifact.savingIds.includes(artifact.id)
  )
  const hasChanges = unsaved !== undefined
  const code = unsaved?.content ?? artifact.content
  const runner = runnerFor(artifact.language ?? '')

  const change = (content: string) => {
    dispatch(changeSource({ artifactId: artifact.id, content }))
  }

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
      <CodeEditor
        code={code}
        extension={extension}
        isReadOnly={isSaving}
        onChange={change}
      />
      {runner && <ArtifactCodeRunner runner={runner} code={code} />}
    </div>
  )
}

export default SourceEditor
