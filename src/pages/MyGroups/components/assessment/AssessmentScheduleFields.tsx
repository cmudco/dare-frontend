import { useFormikContext } from 'formik'
import { DateTimePicker } from '@/components/ui/date-time-picker'
import { Label } from '@/components/ui/label'
import AssessmentFieldError from './AssessmentFieldError'
import type { AssessmentFormValues } from './assessmentForm'

/** When the assessment starts and ends. */
const AssessmentScheduleFields = () => {
  const { values, setFieldTouched, setFieldValue } =
    useFormikContext<AssessmentFormValues>()

  // The pickers have no blur to mark the field touched, so a change does.
  const setMoment = (field: 'startsAt' | 'endsAt') => (value: string) => {
    setFieldTouched(field, true, false)
    setFieldValue(field, value)
  }

  return (
    <div className='grid grid-cols-1 gap-4 xl:grid-cols-2'>
      <div>
        <Label htmlFor='assessmentStartsAt'>Starts</Label>
        <div className='mt-1'>
          <DateTimePicker
            id='assessmentStartsAt'
            timeLabel='Start time'
            value={values.startsAt}
            onChange={setMoment('startsAt')}
          />
        </div>
        <AssessmentFieldError name='startsAt' />
      </div>
      <div>
        <Label htmlFor='assessmentEndsAt'>Ends</Label>
        <div className='mt-1'>
          <DateTimePicker
            id='assessmentEndsAt'
            timeLabel='End time'
            minDate={values.startsAt.slice(0, 10) || undefined}
            value={values.endsAt}
            onChange={setMoment('endsAt')}
          />
        </div>
        <AssessmentFieldError name='endsAt' />
      </div>
    </div>
  )
}

export default AssessmentScheduleFields
