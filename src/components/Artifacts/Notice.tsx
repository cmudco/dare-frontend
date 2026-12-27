import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface NoticeProps {
  text: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}

/** One quiet line about something that did not work, and a way on. */
const Notice = ({
  text,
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
    {text}
    {onRetry && (
      <Button variant='outline' size='sm' className='h-7' onClick={onRetry}>
        {retryLabel}
      </Button>
    )}
  </div>
)

export default Notice
