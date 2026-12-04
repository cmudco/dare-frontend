import { useFormik } from 'formik'
import * as Yup from 'yup'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DateTimePicker } from '@/components/ui/date-time-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { saveAssessmentSettings } from '@/redux/asyncThunks/assessment'
import {
  selectAssessmentSettings,
  selectAssessmentSettingsStatus,
} from '@/redux/assessmentSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { Prompt } from '@/redux/types/prompt'
import {
  AssessmentFeature,
  type AssessmentSettings,
  type AssessmentSettingsInput,
} from '@/redux/types/assessment'
import {
  ASSESSMENT_FEATURE_LABELS,
  fromDateTimeInput,
  toDateTimeInput,
} from '@/utils/assessment'
import { toast } from '@/utils/toast'
import { cn } from '@/lib/utils'
import SavedPromptPicker from './SavedPromptPicker'

const TITLE_MAX = 160
const MASTER_PROMPT_MAX = 20000
const STUDENT_NOTE_MAX = 2000

const FEATURE_HINTS: Record<AssessmentFeature, string> = {
  [AssessmentFeature.WEB_SEARCH]: 'The model may search and read web pages.',
  [AssessmentFeature.ARTIFACTS]:
    'The model may write documents and code beside the chat.',
  [AssessmentFeature.IMAGE_GENERATION]: 'Students may generate images.',
}

/** The form's shape: the two moments are local `yyyy-MM-ddTHH:mm` values. */
type AssessmentFormValues = AssessmentSettingsInput

const toFormValues = (settings: AssessmentSettings): AssessmentFormValues => ({
  isActive: settings.isActive,
  title: settings.title,
  startsAt: toDateTimeInput(settings.startsAt),
  endsAt: toDateTimeInput(settings.endsAt),
  masterPrompt: settings.masterPrompt,
  savedPrompt: settings.savedPrompt,
  studentNote: settings.studentNote,
  allowedFeatures: settings.allowedFeatures,
})

const NEW_ASSESSMENT: AssessmentFormValues = {
  isActive: false,
  title: '',
  startsAt: '',
  endsAt: '',
  masterPrompt: '',
  savedPrompt: null,
  studentNote: '',
  allowedFeatures: [],
}

const validationSchema = Yup.object({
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

interface AssessmentCardProps {
  groupId: number
  accessCode: string
}

/** Where a group's owner switches on and sets up its assessment. */
const AssessmentCard = ({ groupId, accessCode }: AssessmentCardProps) => {
  const dispatch = useAppDispatch()
  const settings = useAppSelector(selectAssessmentSettings(groupId))
  const status = useAppSelector(selectAssessmentSettingsStatus)

  const formik = useFormik<AssessmentFormValues>({
    initialValues: settings ? toFormValues(settings) : NEW_ASSESSMENT,
    enableReinitialize: true,
    validationSchema,
    onSubmit: async (values) => {
      try {
        await dispatch(
          saveAssessmentSettings({
            groupId,
            settings: {
              ...values,
              title: values.title.trim(),
              startsAt: fromDateTimeInput(values.startsAt),
              endsAt: fromDateTimeInput(values.endsAt),
            },
          })
        ).unwrap()
        toast.success(
          values.isActive ? 'Assessment saved.' : 'Assessment switched off.'
        )
      } catch (rejection) {
        toast.error(rejection as string)
      }
    },
  })

  const { values, errors, touched } = formik
  const fieldError = (field: keyof AssessmentFormValues) =>
    touched[field] && typeof errors[field] === 'string' ? errors[field] : null

  // The prompt is either one of the owner's saved prompts, shown as it is,
  // or text written here. Never both.
  const usesSavedPrompt = values.savedPrompt !== null
  // A prompt just picked is named by the owner's list; one saved earlier, and
  // since deleted, by the name the server kept.
  const savedPromptTitle =
    useAppSelector(
      (state) =>
        state.prompt.prompts.find((prompt) => prompt.id === values.savedPrompt)
          ?.title
    ) ?? settings?.savedPromptTitle
  const pickSavedPrompt = (prompt: Prompt) =>
    formik.setValues({
      ...values,
      savedPrompt: prompt.id,
      masterPrompt: prompt.content,
    })
  const writeOwnPrompt = () => formik.setFieldValue('savedPrompt', null)

  // The pickers have no blur to mark the field touched, so a change does.
  const setMoment = (field: 'startsAt' | 'endsAt') => (value: string) => {
    formik.setFieldTouched(field, true, false)
    formik.setFieldValue(field, value)
  }

  const toggleFeature = (feature: AssessmentFeature, allowed: boolean) =>
    formik.setFieldValue(
      'allowedFeatures',
      allowed
        ? [...values.allowedFeatures, feature]
        : values.allowedFeatures.filter((kept) => kept !== feature)
    )

  return (
    <Card>
      <CardHeader>
        <div className='flex items-start justify-between gap-4'>
          <div className='space-y-1.5'>
            <CardTitle className='text-lg font-medium'>
              Assessment mode
            </CardTitle>
            <CardDescription>
              Run a timed assessment for this group. While it runs, students can
              only chat inside it, every chat follows your prompt, and you can
              read what each student did. Students outside the group join with
              the code <span className='font-medium'>{accessCode}</span>.
            </CardDescription>
          </div>
          <Switch
            id='assessmentActive'
            aria-label='Assessment mode'
            checked={values.isActive}
            onCheckedChange={(checked) =>
              formik.setFieldValue('isActive', checked)
            }
          />
        </div>
      </CardHeader>
      {status === 'loading' && (
        <CardContent>
          <Skeleton className='h-24 w-full' />
        </CardContent>
      )}
      {status === 'failed' && (
        <CardContent>
          <p role='alert' className='text-sm text-destructive'>
            Could not load this group&apos;s assessment. Reload the page to try
            again.
          </p>
        </CardContent>
      )}
      {status === 'succeeded' && (values.isActive || settings) && (
        <CardContent>
          <form onSubmit={formik.handleSubmit} className='space-y-5 text-sm'>
            <div>
              <Label htmlFor='assessmentTitle'>Name</Label>
              <Input
                id='assessmentTitle'
                placeholder='History 101, Midterm 2'
                maxLength={TITLE_MAX}
                className='mt-1 h-10'
                {...formik.getFieldProps('title')}
              />
              {fieldError('title') && (
                <p className='mt-1 text-xs text-destructive'>
                  {fieldError('title')}
                </p>
              )}
            </div>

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
                {fieldError('startsAt') && (
                  <p className='mt-1 text-xs text-destructive'>
                    {fieldError('startsAt')}
                  </p>
                )}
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
                {fieldError('endsAt') && (
                  <p className='mt-1 text-xs text-destructive'>
                    {fieldError('endsAt')}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className='flex items-center justify-between gap-3'>
                <Label htmlFor='assessmentMasterPrompt'>Prompt</Label>
                <SavedPromptPicker onPick={pickSavedPrompt} />
              </div>
              <p className='mt-0.5 text-xs text-muted-foreground'>
                The model follows this in every chat of the assessment. Students
                never see it and cannot change it.
              </p>
              {usesSavedPrompt && (
                <div className='mt-2 flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2'>
                  <p className='min-w-0 text-sm'>
                    Using your saved prompt{' '}
                    <span className='font-medium'>{savedPromptTitle}</span>
                    <span className='block text-xs text-muted-foreground'>
                      The assessment keeps it as it reads now. To change the
                      wording, write your own.
                    </span>
                  </p>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 shrink-0'
                    onClick={writeOwnPrompt}
                  >
                    Write my own
                  </Button>
                </div>
              )}
              <Textarea
                id='assessmentMasterPrompt'
                rows={6}
                maxLength={MASTER_PROMPT_MAX}
                readOnly={usesSavedPrompt}
                placeholder='You are a tutor for this exam. Guide the student with questions and never write the answer for them.'
                className={cn(
                  'mt-2',
                  usesSavedPrompt && 'bg-muted text-muted-foreground'
                )}
                {...formik.getFieldProps('masterPrompt')}
              />
            </div>

            <div>
              <Label htmlFor='assessmentStudentNote'>Note to students</Label>
              <p className='mt-0.5 text-xs text-muted-foreground'>
                Shown in the rules panel beside the chat.
              </p>
              <Textarea
                id='assessmentStudentNote'
                rows={3}
                maxLength={STUDENT_NOTE_MAX}
                placeholder='Answer all three questions. Cite your sources.'
                className='mt-1'
                {...formik.getFieldProps('studentNote')}
              />
            </div>

            <fieldset className='space-y-3'>
              <legend className='text-sm font-medium'>
                Students may also use
              </legend>
              {Object.values(AssessmentFeature).map((feature) => (
                <div key={feature} className='flex items-center gap-3'>
                  <Switch
                    id={`assessment-${feature}`}
                    checked={values.allowedFeatures.includes(feature)}
                    onCheckedChange={(allowed) =>
                      toggleFeature(feature, allowed)
                    }
                  />
                  <Label
                    htmlFor={`assessment-${feature}`}
                    className='cursor-pointer font-normal'
                  >
                    <span className='font-medium'>
                      {ASSESSMENT_FEATURE_LABELS[feature]}
                    </span>
                    <span className='ml-2 text-muted-foreground'>
                      {FEATURE_HINTS[feature]}
                    </span>
                  </Label>
                </div>
              ))}
              <p className='text-xs text-muted-foreground'>
                Plain chat is always on. Sources, projects, templates,
                workflows, research, agents and memory stay locked until the
                assessment ends.
              </p>
            </fieldset>

            <div className='flex justify-end pt-1'>
              <Button
                type='submit'
                disabled={formik.isSubmitting || !formik.dirty}
              >
                {formik.isSubmitting ? 'Saving…' : 'Save assessment'}
              </Button>
            </div>
          </form>
        </CardContent>
      )}
    </Card>
  )
}

export default AssessmentCard
