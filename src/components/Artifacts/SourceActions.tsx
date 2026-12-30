import { Download } from 'lucide-react'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { fileName, triggerBrowserDownload } from '@/utils/download'
import ActionButton from './ActionButton'
import CopyButton from './CopyButton'

interface SourceActionsProps {
  artifact: LoadedArtifact
  /** What the source is written in, as a file ending. */
  extension: string
}

/** Copies the source of a version or saves it as a file. */
const SourceActions = ({ artifact, extension }: SourceActionsProps) => {
  const { title, content } = artifact

  const save = () => {
    const file = new Blob([content], { type: 'text/plain' })
    triggerBrowserDownload(file, fileName(title, extension))
  }

  return (
    <>
      <CopyButton text={content} />
      <ActionButton icon={Download} label='Download' onClick={save} />
    </>
  )
}

export default SourceActions
