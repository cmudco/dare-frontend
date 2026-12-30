import { Badge } from '@/components/ui/badge'
import { TranscriptRole, type TranscriptRow } from '@/redux/types/assessment'
import { formatMoment } from '@/utils/assessment'
import { cn } from '@/lib/utils'
import TranscriptText from './TranscriptText'

interface TranscriptMessageProps {
  message: TranscriptRow
}

/** One message of the record, with what happened to it since it was sent. */
const TranscriptMessage = ({ message }: TranscriptMessageProps) => {
  const fromStudent = message.role === TranscriptRole.STUDENT
  return (
    <li
      className={cn(
        'rounded-lg border border-border p-3',
        fromStudent ? 'bg-muted' : 'bg-background'
      )}
    >
      <div className='mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
        <span className='font-semibold text-foreground'>
          {fromStudent ? 'Student' : message.model || 'Assistant'}
        </span>
        <span>{formatMoment(message.sentAt)}</span>
        {message.isEdited && <Badge variant='outline'>Edited</Badge>}
        {message.isRegenerated && <Badge variant='outline'>Regenerated</Badge>}
        {message.isDeleted && <Badge variant='destructive'>Deleted</Badge>}
      </div>
      <TranscriptText text={message.text} />
      {message.made && (
        <p className='mt-2 text-xs text-muted-foreground'>
          Made: {message.made}
        </p>
      )}
      {message.originalText && (
        <details className='mt-2 text-sm'>
          <summary className='cursor-pointer text-xs text-muted-foreground'>
            First version
          </summary>
          <TranscriptText
            text={message.originalText}
            className='mt-1 text-muted-foreground'
          />
        </details>
      )}
    </li>
  )
}

export default TranscriptMessage
