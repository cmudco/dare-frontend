import { CalendarClock } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useServerNow } from '@/hooks/useServerNow'
import { useAppSelector } from '@/redux/hooks'
import { selectNextAssessment } from '@/redux/assessmentSlice'
import { formatMoment, formatWait } from '@/utils/assessment'

/** Tells a student, ahead of time, that an assessment will lock their account. */
const UpcomingAssessmentChip = () => {
  const assessment = useAppSelector(selectNextAssessment)
  const now = useServerNow(30_000)

  if (!assessment) return null

  const wait = formatWait(Date.parse(assessment.startsAt) - now)

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            className='hidden max-w-[22rem] items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground md:flex'
          >
            <CalendarClock className='h-3.5 w-3.5 shrink-0' aria-hidden />
            <span className='truncate'>
              <span className='lg:hidden'>Assessment</span>
              <span className='hidden lg:inline'>
                {assessment.title} starts
              </span>{' '}
              in {wait}
            </span>
          </span>
        </TooltipTrigger>
        <TooltipContent className='max-w-xs'>
          From {formatMoment(assessment.startsAt)} to{' '}
          {formatMoment(assessment.endsAt)} your account is locked to this
          assessment. Your other chats and files come back when it ends.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default UpcomingAssessmentChip
