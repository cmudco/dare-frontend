import { CalendarClock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useServerNow } from '@/hooks/useServerNow'
import { selectUpcomingAssessments } from '@/redux/assessmentSlice'
import { useAppSelector } from '@/redux/hooks'
import { formatWait } from '@/utils/assessment'
import UpcomingAssessmentRow from './UpcomingAssessmentRow'

/**
 * Tells a student, ahead of time, which assessments will lock their account:
 * the next one on the button, all of them in the list it opens.
 */
const UpcomingAssessments = () => {
  const assessments = useAppSelector(selectUpcomingAssessments)
  const now = useServerNow(30_000)
  const [next, ...later] = assessments

  if (!next) return null

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='hidden h-8 max-w-[24rem] gap-1.5 rounded-full px-3 text-xs md:flex'
        >
          <CalendarClock aria-hidden />
          <span className='truncate'>
            <span className='lg:hidden'>Assessment</span>
            <span className='hidden lg:inline'>
              {next.title} starts
            </span> in {formatWait(Date.parse(next.startsAt) - now)}
          </span>
          {later.length > 0 && (
            <Badge variant='secondary' className='shrink-0 px-1.5'>
              +{later.length}
              <span className='sr-only'> more</span>
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='end'
        className='w-[min(24rem,calc(100vw-2rem))] p-0'
      >
        <div className='border-b border-border p-4'>
          <h3 className='text-sm font-semibold'>Upcoming assessments</h3>
          <p className='mt-0.5 text-xs text-muted-foreground'>
            While one runs, your account is locked to it. Your other chats and
            files come back when it ends.
          </p>
        </div>
        <ul className='max-h-[min(24rem,60vh)] divide-y divide-border overflow-y-auto'>
          {assessments.map((assessment) => (
            <UpcomingAssessmentRow
              key={assessment.id}
              assessment={assessment}
              now={now}
            />
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

export default UpcomingAssessments
