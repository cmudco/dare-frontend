import { FormikProvider, useFormik } from 'formik'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
import { toast } from '@/utils/toast'
import AssessmentFeatureSwitches from './AssessmentFeatureSwitches'
import AssessmentFieldError from './AssessmentFieldError'
import AssessmentPromptField from './AssessmentPromptField'
import AssessmentScheduleFields from './AssessmentScheduleFields'
import {
  NEW_ASSESSMENT,
  STUDENT_NOTE_MAX,
  TITLE_MAX,
  assessmentFormSchema,
  toFormValues,
  toSettingsInput,
  type AssessmentFormValues,
} from './assessmentForm'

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
    validationSchema: assessmentFormSchema,
    onSubmit: async (values) => {
      try {
        await dispatch(
          saveAssessmentSettings({
            groupId,
            settings: toSettingsInput(values),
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
            checked={formik.values.isActive}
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
      {status === 'succeeded' && (formik.values.isActive || settings) && (
        <CardContent>
          <FormikProvider value={formik}>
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
                <AssessmentFieldError name='title' />
              </div>

              <AssessmentScheduleFields />

              <AssessmentPromptField
                storedPromptTitle={settings?.savedPromptTitle ?? null}
              />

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

              <AssessmentFeatureSwitches />

              <div className='flex justify-end pt-1'>
                <Button
                  type='submit'
                  disabled={formik.isSubmitting || !formik.dirty}
                >
                  {formik.isSubmitting ? 'Saving…' : 'Save assessment'}
                </Button>
              </div>
            </form>
          </FormikProvider>
        </CardContent>
      )}
    </Card>
  )
}

export default AssessmentCard
