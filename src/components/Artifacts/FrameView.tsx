import { createPortal } from 'react-dom'
import { Download } from 'lucide-react'
import { useAskForFix } from '@/hooks/useAskForFix'
import { selectIsBeingWritten } from '@/redux/conversationSlice'
import { useAppSelector } from '@/redux/hooks'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { fileName, triggerBrowserDownload } from '@/utils/download'
import ActionButton from './ActionButton'
import type { FrameKind } from './frameProtocol'
import ImageButton from './ImageButton'
import { traitsOf } from './kinds'
import LockedFrame from './LockedFrame'
import Notice from './Notice'
import { useFrame } from './useFrame'

interface FrameViewProps {
  kind: FrameKind
  artifact: LoadedArtifact
  /** Where the panel has its buttons. */
  actions: HTMLElement
}

/** A page, slides or a document, as large as the panel. */
const FrameView = ({ kind, artifact, actions }: FrameViewProps) => {
  const frame = useFrame(kind, artifact)
  const askForFix = useAskForFix(artifact, frame.error)
  // Until the reply ends, the model may still put right what failed.
  const isBeingWritten = useAppSelector(
    (state) =>
      !artifact.isDraft && selectIsBeingWritten(state, artifact.messageId)
  )
  const { title } = artifact
  const { file } = traitsOf(artifact.kind)

  const saveFile = () => {
    if (!file || !frame.file) return
    const blob = new Blob([frame.file], { type: file.mimeType })
    triggerBrowserDownload(blob, fileName(title, file.extension))
  }

  if (frame.error && !isBeingWritten)
    return (
      <Notice
        text={`"${title}" did not work.`}
        reason={frame.error}
        onRetry={askForFix}
        className='h-full justify-center p-6'
      />
    )
  return (
    <>
      <LockedFrame frame={frame} title={title} height='100%' />
      {createPortal(
        <>
          {file && (
            <ActionButton
              icon={Download}
              label='Download'
              disabled={!frame.isDrawn || !frame.file}
              onClick={saveFile}
            />
          )}
          <ImageButton title={title} frame={frame} />
        </>,
        actions
      )}
    </>
  )
}

export default FrameView
