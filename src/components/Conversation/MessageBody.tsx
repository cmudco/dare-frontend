import { useMemo } from 'react'
import { SquarePen } from 'lucide-react'
import ArtifactCard from '@/components/Artifacts/ArtifactCard'
import InlineVisual from '@/components/Artifacts/InlineVisual'
import { traitsOf } from '@/components/Artifacts/kinds'
import { PANEL_ID } from '@/components/Artifacts/usePanelFocus'
import { Markdown } from '@/components/Markdown/Markdown'
import type { MarkdownFence } from '@/components/Markdown/Markdown'
import { Button } from '@/components/ui/button'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { selectIsReadOnly } from '@/redux/assessmentSlice'
import { openSnippetArtifact } from '@/redux/asyncThunks/artifact'
import { selectIsVisitor } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import { isSenderMessage, type Message } from '@/redux/types/conversation'
import type { ArtifactKind } from '@/utils/constants/artifact'
import { splitReply } from '@/utils/splitReply'
import { toast } from '@/utils/toast'

interface MessageBodyProps {
  message: Message
  /** What to show of it: its own text or the one before a change. */
  text: string
  visuals: Artifact[]
}

/** The text of a message, with each visual where it was made. */
const MessageBody = ({ message, text, visuals }: MessageBodyProps) => {
  const dispatch = useAppDispatch()
  const enableArtifacts = useFeatureFlag('enableArtifacts')
  const chat = useAppSelector((state) => state.conversation.activeConversation)
  const parts = useMemo(() => splitReply(text, visuals), [text, visuals])
  const isReply = !isSenderMessage(message)
  const isStreaming = Boolean(message.streaming)

  // Owners can turn a reply's code into artifacts. Cards show while the answer
  // streams, but open only once the message is saved.
  const isVisitor = useAppSelector(selectIsVisitor)
  const isReadOnly = useAppSelector(selectIsReadOnly)
  const canUseArtifacts = enableArtifacts && isReply && !isVisitor
  const canEdit = canUseArtifacts && !isReadOnly && !isStreaming

  const open = async (
    { language, code }: MarkdownFence,
    isEditing: boolean
  ) => {
    if (!chat) return
    const { conversationId } = chat
    const request = { messageId: message.id, language, content: code }
    const result = await dispatch(
      openSnippetArtifact({ conversationId, request, isEditing })
    )
    if (openSnippetArtifact.rejected.match(result))
      toast.error(result.payload ?? "Couldn't open this code.")
  }

  const editButton = (fence: MarkdownFence) => (
    <Button
      variant='ghost'
      size='sm'
      className='h-6 w-6 p-0 text-muted-foreground'
      aria-controls={PANEL_ID}
      aria-label='Open in editor'
      title='Open in editor'
      onClick={() => open(fence, true)}
    >
      <SquarePen className='h-3.5 w-3.5' />
    </Button>
  )
  const codeCard = (
    fence: MarkdownFence,
    kind: ArtifactKind,
    isComplete: boolean
  ) => {
    const isReady = isComplete && !isStreaming
    const { label, name: pattern } = traitsOf(kind)
    const name = pattern?.exec(fence.code)?.[1]
    return (
      <ArtifactCard
        kind={kind}
        title={name ?? label}
        detail={isReady ? undefined : 'being written'}
        disabled={!isReady}
        onOpen={() => open(fence, false)}
      />
    )
  }

  return parts.map((part, index) =>
    part.type === 'visual' ? (
      <InlineVisual
        key={part.visual.id}
        artifact={part.visual}
        isReplyRunning={isStreaming}
      />
    ) : (
      <Markdown
        key={`text-${index}`}
        content={part.text}
        streaming={isStreaming && index === parts.length - 1}
        fenceAction={canEdit ? editButton : undefined}
        renderCard={canUseArtifacts ? codeCard : undefined}
        runnable={isReply}
      />
    )
  )
}

export default MessageBody
