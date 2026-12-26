import { Reply } from 'lucide-react'

interface QuestionBubbleProps {
  text: string
  /** The news it is about. */
  quote?: string
}

/** What the user asked, sent or still waiting for its turn. */
export const QuestionBubble = ({ text, quote }: QuestionBubbleProps) => (
  <div className='flex justify-end'>
    <div className='max-w-[85%] rounded-3xl rounded-br-lg bg-foreground px-4 py-2.5 text-sm text-background'>
      {quote && (
        <p className='mb-1 flex items-center gap-1.5 text-xs opacity-70'>
          <Reply className='h-3 w-3 shrink-0' aria-hidden />
          <span className='truncate'>{quote}</span>
        </p>
      )}
      <p className='break-words whitespace-pre-wrap'>{text}</p>
    </div>
  </div>
)
