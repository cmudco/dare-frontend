import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const REASON_MAX = 500

interface DeclineReasonFormProps {
  /** Who shared the memory, and so who reads the reason. */
  memberName: string
  submitting: boolean
  onConfirm: (reason: string) => void
  onCancel: () => void
}

/** The last step of declining: an optional reason for the member. */
const DeclineReasonForm = ({
  memberName,
  submitting,
  onConfirm,
  onCancel,
}: DeclineReasonFormProps) => {
  const [reason, setReason] = useState('')
  const fieldId = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onConfirm(reason.trim())
  }

  return (
    <form onSubmit={handleSubmit} className='mt-3 space-y-2'>
      <Label htmlFor={fieldId}>Reason (optional)</Label>
      <Textarea
        id={fieldId}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={REASON_MAX}
        rows={2}
        disabled={submitting}
        autoFocus
        className='min-h-[60px]'
      />
      <p className='text-xs text-muted-foreground'>
        {memberName} will see this next to their memory.
      </p>
      <div className='flex items-center gap-2'>
        <Button
          type='submit'
          size='sm'
          variant='secondary'
          disabled={submitting}
        >
          Decline
        </Button>
        <Button
          type='button'
          size='sm'
          variant='ghost'
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default DeclineReasonForm
