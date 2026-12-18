import * as Yup from 'yup'
import type {
  AssessmentSettings,
  AssessmentSettingsInput,
} from '@/redux/types/assessment'
import { fromDateTimeInput, toDateTimeInput } from '@/utils/assessment'

export const TITLE_MAX = 160
export const MASTER_PROMPT_MAX = 20000
export const STUDENT_NOTE_MAX = 2000

/** The form's shape: the two moments are local `yyyy-MM-ddTHH:mm` values. */
export type AssessmentFormValues = AssessmentSettingsInput

export const NEW_ASSESSMENT: AssessmentFormValues = {
  isActive: false,
  title: '',
  startsAt: '',
  endsAt: '',
  masterPrompt: '',
  savedPrompt: null,
  studentNote: '',
  allowedFeatures: [],
}

export const toFormValues = (
  settings: AssessmentSettings
): AssessmentFormValues => ({
  isActive: settings.isActive,
  title: settings.title,
  startsAt: toDateTimeInput(settings.startsAt),
  endsAt: toDateTimeInput(settings.endsAt),
  masterPrompt: settings.masterPrompt,
  savedPrompt: settings.savedPrompt,
  studentNote: settings.studentNote,
  allowedFeatures: settings.allowedFeatures,
})

export const toSettingsInput = (
  values: AssessmentFormValues
): AssessmentSettingsInput => ({
  ...values,
  title: values.title.trim(),
  startsAt: fromDateTimeInput(values.startsAt),
  endsAt: fromDateTimeInput(values.endsAt),
})

export const assessmentFormSchema = Yup.object({
  title: Yup.string().trim().required('Give it a name.').max(TITLE_MAX),
  startsAt: Yup.string().required('Pick when it starts.'),
  endsAt: Yup.string()
    .required('Pick when it ends.')
    .test(
      'after-start',
      'The end must be after the start.',
      (endsAt, { parent }) =>
        !endsAt || !parent.startsAt || endsAt > parent.startsAt
    ),
  masterPrompt: Yup.string().max(MASTER_PROMPT_MAX),
  studentNote: Yup.string().max(STUDENT_NOTE_MAX),
})
