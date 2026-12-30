import { useFormikContext } from 'formik'
import type { AssessmentFormValues } from './assessmentForm'

interface AssessmentFieldErrorProps {
  name: keyof AssessmentFormValues
}

/** A touched field's validation message, when it has one. */
const AssessmentFieldError = ({ name }: AssessmentFieldErrorProps) => {
  const { errors, touched } = useFormikContext<AssessmentFormValues>()
  const message = touched[name] ? errors[name] : undefined

  if (typeof message !== 'string') return null
  return <p className='mt-1 text-xs text-destructive'>{message}</p>
}

export default AssessmentFieldError
