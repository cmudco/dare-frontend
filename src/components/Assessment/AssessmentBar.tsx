import { ListChecks, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useServerNow } from '@/hooks/useServerNow'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  openAssessmentRules,
  selectRunningAssessment,
} from '@/redux/assessmentSlice'
import { formatCountdown } from '@/utils/assessment'
import { cn } from '@/lib/utils'

const FINAL_STRETCH_MS = 5 * 60 * 1000

/** Runs across the top of the app for the length of an assessment. */
const AssessmentBar = () => {
  const dispatch = useAppDispatch()
  const assessment = useAppSelector(selectRunningAssessment)
  const now = useServerNow(1000)

  if (!assessment) return null

  const remainingMs = Date.parse(assessment.endsAt) - now
  const finalStretch = remainingMs <= FINAL_STRETCH_MS

  return (
    <div
      role='region'
      aria-label='Assessment in progress'
      className={cn(
        'flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-sm transition-colors duration-500',
        finalStretch
          ? 'bg-destructive text-destructive-foreground'
          : 'bg-foreground text-background'
      )}
    >
      <div className='flex min-w-0 items-center gap-2'>
        <Lock className='h-4 w-4 shrink-0' aria-hidden />
        <span className='truncate font-semibold'>{assessment.title}</span>
        <span className='hidden truncate opacity-80 md:inline'>
          {assessment.instructor
            ? `${assessment.instructor} can read every chat you make here.`
            : 'Your instructor can read every chat you make here.'}
        </span>
      </div>
      <div className='flex shrink-0 items-center gap-3'>
        <span className='flex items-baseline gap-1.5'>
          <span className='opacity-80'>Ends in</span>
          <span
            role='timer'
            className='text-base font-semibold tabular-nums'
            aria-label={`${formatCountdown(remainingMs)} left`}
          >
            {formatCountdown(remainingMs)}
          </span>
        </span>
        <Button
          size='sm'
          variant='secondary'
          className='h-7 gap-1.5'
          onClick={() => dispatch(openAssessmentRules())}
        >
          <ListChecks className='h-3.5 w-3.5' aria-hidden />
          Rules
        </Button>
      </div>
    </div>
  )
}

export default AssessmentBar
