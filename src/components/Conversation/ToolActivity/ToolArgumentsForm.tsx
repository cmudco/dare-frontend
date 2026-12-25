import { useFormik } from 'formik'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { argumentLabel, argumentText } from '@/utils/toolActivityPresentation'

interface ToolArgumentsFormProps {
  /** Prefix that keeps field ids apart when several calls wait. */
  id: string
  toolArguments: Record<string, unknown>
  onSave: (toolArguments: Record<string, unknown>) => void
  onCancel: () => void
}

interface ArgumentField {
  name: string
  text: string
  original: unknown
}

/** Text stays text; anything else is typed as JSON and keeps its type. */
const parseArgument = ({ text, original }: ArgumentField): unknown => {
  if (typeof original === 'string') return text
  try {
    return JSON.parse(text)
  } catch (error) {
    // An empty value never said which type it takes.
    if (original === null) return text
    throw error
  }
}

const kindOf = (value: unknown) => {
  if (value === null) return 'null'
  return Array.isArray(value) ? 'array' : typeof value
}

const keepsKind = (field: ArgumentField) => {
  try {
    return (
      field.original === null ||
      kindOf(parseArgument(field)) === kindOf(field.original)
    )
  } catch {
    return false
  }
}

// Not a Yup schema: Formik hands those an empty text as undefined.
const validate = ({ fields }: { fields: ArgumentField[] }) =>
  fields.every(keepsKind)
    ? {}
    : {
        fields: fields.map((field) =>
          keepsKind(field) ? undefined : 'Use the same kind of value as before.'
        ),
      }

/** Changes what a waiting tool call will send. */
export const ToolArgumentsForm = ({
  id,
  toolArguments,
  onSave,
  onCancel,
}: ToolArgumentsFormProps) => {
  const formik = useFormik<{ fields: ArgumentField[] }>({
    initialValues: {
      fields: Object.entries(toolArguments).map(([name, original]) => ({
        name,
        text: argumentText(original),
        original,
      })),
    },
    validate,
    validateOnChange: false,
    onSubmit: ({ fields }) =>
      onSave(
        Object.fromEntries(
          fields.map((field) => [field.name, parseArgument(field)])
        )
      ),
  })
  const errors = (formik.errors.fields ?? []) as (string | undefined)[]

  return (
    <form onSubmit={formik.handleSubmit} className='mt-2 space-y-2'>
      {formik.values.fields.map((field, index) => {
        const fieldId = `${id}-${index}`
        const error = errors[index]
        return (
          <div key={field.name}>
            <Label htmlFor={fieldId} className='text-xs text-muted-foreground'>
              {argumentLabel(field.name)}
            </Label>
            <Textarea
              id={fieldId}
              name={`fields.${index}.text`}
              value={field.text}
              onChange={formik.handleChange}
              autoFocus={index === 0}
              rows={Math.min(6, field.text.split('\n').length)}
              aria-invalid={!!error}
              aria-describedby={error ? `${fieldId}-error` : undefined}
              className='mt-1 min-h-9 text-xs md:text-xs'
            />
            {error && (
              <p
                id={`${fieldId}-error`}
                className='mt-1 text-xs text-destructive'
              >
                {error}
              </p>
            )}
          </div>
        )
      })}
      <div className='flex gap-2'>
        <Button type='submit' size='sm' variant='outline' className='h-8'>
          Save changes
        </Button>
        <Button
          type='button'
          size='sm'
          variant='ghost'
          className='h-8'
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
