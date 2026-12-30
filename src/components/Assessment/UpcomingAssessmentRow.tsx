import type { StudentAssessment } from '@/redux/types/assessment'
import { formatMoment, formatWait } from '@/utils/assessment'

interface UpcomingAssessmentRowProps {
  assessment: StudentAssessment
  /** The server's clock, in milliseconds. */
  now: number
}

/** One assessment the student is due to sit: what, when and who runs it. */
const UpcomingAssessmentRow = ({
  assessment,
  now,
}: UpcomingAssessmentRowProps) => (
  <li className='flex items-start justify-between gap-3 px-4 py-3'>
    <div className='min-w-0'>
      <p className='truncate text-sm font-medium'>{assessment.title}</p>
      <p className='text-xs text-muted-foreground'>
        {formatMoment(assessment.startsAt)} to {formatMoment(assessment.endsAt)}
      </p>
      {assessment.instructor && (
        <p className='truncate text-xs text-muted-foreground'>
          Run by {assessment.instructor}
        </p>
      )}
    </div>
    <span className='shrink-0 text-xs text-muted-foreground'>
      in {formatWait(Date.parse(assessment.startsAt) - now)}
    </span>
  </li>
)

export default UpcomingAssessmentRow
