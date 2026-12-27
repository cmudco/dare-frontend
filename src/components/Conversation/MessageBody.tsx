import { useMemo } from 'react'
import InlineVisual from '@/components/Artifacts/InlineVisual'
import { OpenInEditorButton } from '@/components/Artifacts/OpenInEditorButton'
import SnippetArtifactCard from '@/components/Artifacts/SnippetArtifactCard'
import { Markdown } from '@/components/Markdown/Markdown'
import type {
  ArtifactCardState,
  MarkdownFence,
} from '@/components/Markdown/Markdown'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { useAppSelector } from '@/redux/hooks'
import type { Artifact } from '@/redux/types/artifact'
import { isSenderMessage, type Message } from '@/redux/types/conversation'
import { splitReply } from '@/utils/splitReply'

interface MessageBodyProps {
  message: Message
  /** What to show of it: its own text or the one before a change. */
  text: string
  visuals: Artifact[]
}

/** The text of a message, with each visual where it was made. */
const MessageBody = ({ message, text, visuals }: MessageBodyProps) => {
  const enableArtifacts = useFeatureFlag('enableArtifacts')
  const chat = useAppSelector((state) => state.conversation.activeConversation)
  const parts = useMemo(() => splitReply(text, visuals), [text, visuals])
  const isReply = !isSenderMessage(message)
  const isStreaming = Boolean(message.streaming)

  // Owners can turn a reply's code into artifacts. Cards show while the answer
  // streams, but open only once the message is saved.
  const canUseArtifacts = enableArtifacts && isReply && chat?.isOwner !== false

  const openInEditor = (fence: MarkdownFence) =>
    chat && (
      <OpenInEditorButton
        conversationId={chat.conversationId}
        messageId={message.id}
        fence={fence}
      />
    )
  const codeCard = (fence: MarkdownFence, card: ArtifactCardState) =>
    chat && (
      <SnippetArtifactCard
        conversationId={chat.conversationId}
        messageId={message.id}
        fence={fence}
        kind={card.kind}
        incomplete={card.incomplete || isStreaming}
        onShowCode={card.onShowCode}
      />
    )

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
        fenceAction={canUseArtifacts && !isStreaming ? openInEditor : undefined}
        renderArtifactCard={canUseArtifacts ? codeCard : undefined}
        runnable={isReply}
      />
    )
  )
}

export default MessageBody
