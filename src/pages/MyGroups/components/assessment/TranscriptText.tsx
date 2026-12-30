import { Markdown } from '@/components/Markdown/Markdown'
import { cn } from '@/lib/utils'

interface TranscriptTextProps {
  text: string
  className?: string
}

/** A message's text, formatted the way the student saw it in the chat. */
const TranscriptText = ({ text, className }: TranscriptTextProps) => (
  <div
    className={cn(
      'prose prose-sm max-w-full wrap-break-word text-foreground dark:prose-invert prose-code:bg-transparent prose-code:p-0 prose-pre:bg-transparent prose-pre:p-0',
      className
    )}
  >
    <Markdown content={text} />
  </div>
)

export default TranscriptText
