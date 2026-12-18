import { useFormikContext } from 'formik'
import PromptContent from '@/components/PromptManager/PromptContent'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAppSelector } from '@/redux/hooks'
import type { Prompt } from '@/redux/types/prompt'
import { htmlToPlainText, isHtmlContent } from '@/utils/contentUtils'
import { MASTER_PROMPT_MAX, type AssessmentFormValues } from './assessmentForm'
import SavedPromptPicker from './SavedPromptPicker'

interface AssessmentPromptFieldProps {
  /** Name the server kept for the saved prompt already on the assessment. */
  storedPromptTitle: string | null
}

/**
 * The prompt every assessment chat runs under: one of the owner's saved
 * prompts, shown as it is, or text written here. Never both.
 */
const AssessmentPromptField = ({
  storedPromptTitle,
}: AssessmentPromptFieldProps) => {
  const { values, setValues, getFieldProps } =
    useFormikContext<AssessmentFormValues>()
  const usesSavedPrompt = values.savedPrompt !== null
  // A prompt just picked is named by the owner's list; one saved earlier, and
  // since deleted, by the name the server kept.
  const savedPromptTitle =
    useAppSelector(
      (state) =>
        state.prompt.prompts.find((prompt) => prompt.id === values.savedPrompt)
          ?.title
    ) ?? storedPromptTitle

  const pickSavedPrompt = (prompt: Prompt) =>
    setValues({
      ...values,
      savedPrompt: prompt.id,
      masterPrompt: prompt.content,
    })

  // Older saved prompts are stored as HTML; the text box takes their words.
  const writeOwnPrompt = () =>
    setValues({
      ...values,
      savedPrompt: null,
      masterPrompt: isHtmlContent(values.masterPrompt)
        ? htmlToPlainText(values.masterPrompt)
        : values.masterPrompt,
    })

  return (
    <div>
      <div className='flex items-center justify-between gap-3'>
        <Label htmlFor='assessmentMasterPrompt'>Prompt</Label>
        <SavedPromptPicker onPick={pickSavedPrompt} />
      </div>
      <p className='mt-0.5 text-xs text-muted-foreground'>
        The model follows this in every chat of the assessment. Students never
        see it and cannot change it.
      </p>
      {usesSavedPrompt && (
        <div className='mt-2 flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2'>
          <p className='min-w-0 text-sm'>
            Using your saved prompt{' '}
            <span className='font-medium'>{savedPromptTitle}</span>
            <span className='block text-xs text-muted-foreground'>
              The assessment keeps it as it reads now. To change the wording,
              write your own.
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
      {usesSavedPrompt ? (
        <div className='mt-2 max-h-64 overflow-y-auto rounded-md border border-border bg-muted p-3'>
          <PromptContent content={values.masterPrompt} />
        </div>
      ) : (
        <Textarea
          id='assessmentMasterPrompt'
          rows={6}
          maxLength={MASTER_PROMPT_MAX}
          placeholder='You are a tutor for this exam. Guide the student with questions and never write the answer for them.'
          className='mt-2'
          {...getFieldProps('masterPrompt')}
        />
      )}
    </div>
  )
}

export default AssessmentPromptField
