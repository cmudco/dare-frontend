import { Lock } from 'lucide-react'

/** Stands in for the composer on a chat whose assessment is not running. */
const AssessmentClosedNotice = () => (
  <div
    role='status'
    className='mb-4 flex w-full max-w-3xl items-center gap-3 rounded-xl border border-border bg-muted px-4 py-3 text-sm text-muted-foreground'
  >
    <Lock className='h-4 w-4 shrink-0' aria-hidden />
    <span>
      This chat is from an assessment that is no longer running. You can read
      it, but it takes no messages.
    </span>
  </div>
)

export default AssessmentClosedNotice
