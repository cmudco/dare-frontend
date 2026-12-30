import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface NoticeProps {
  text: string
  /** For who can put it right, in one line. */
  reason?: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}

/** One quiet line about something that did not work, and a way on. */
const Notice = ({
  text,
  reason,
  onRetry,
  retryLabel = 'Try again',
  className,
}: NoticeProps) => (
  <div
    role='status'
    className={cn(
      'not-prose flex items-center gap-3 text-sm text-muted-foreground',
      className
    )}
  >
    <div className='min-w-0'>
      {text}
      {reason && (
        <p className='truncate text-xs' title={reason}>
          {reason}
        </p>
      )}
    </div>
    {onRetry && (
      <Button
        variant='outline'
        size='sm'
        className='h-7 shrink-0'
        onClick={onRetry}
      >
        {retryLabel}
      </Button>
    )}
  </div>
)

export default Notice
