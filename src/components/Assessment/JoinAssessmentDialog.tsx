import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { joinAssessment } from '@/redux/asyncThunks/assessment'
import { useAppDispatch } from '@/redux/hooks'
import { formatMoment } from '@/utils/assessment'
import { toast } from '@/utils/toast'

interface JoinAssessmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Where a student enters the code their instructor gave them. */
export function JoinAssessmentDialog({
  open,
  onOpenChange,
}: JoinAssessmentDialogProps) {
  const dispatch = useAppDispatch()
  const [accessCode, setAccessCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setAccessCode('')
      setError(null)
    }
    onOpenChange(next)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setJoining(true)
    setError(null)
    try {
      const assessment = await dispatch(
        joinAssessment(accessCode.trim())
      ).unwrap()
      const started = Date.parse(assessment.startsAt) <= Date.now()
      toast.success(
        started
          ? `You're in. ${assessment.title} is running now.`
          : `You're in. ${assessment.title} starts ${formatMoment(assessment.startsAt)}.`
      )
      handleOpenChange(false)
    } catch (rejection) {
      setError(rejection as string)
    } finally {
      setJoining(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='max-w-md'>
        <form onSubmit={handleSubmit} className='space-y-4'>
          <DialogHeader>
            <DialogTitle>Enter an assessment code</DialogTitle>
            <DialogDescription>
              Your instructor gives you this code. While the assessment runs,
              your account is locked to it and your instructor can read the
              chats you make.
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-1.5'>
            <Label htmlFor='assessment-code'>Code</Label>
            <Input
              id='assessment-code'
              value={accessCode}
              onChange={(event) => setAccessCode(event.target.value)}
              autoComplete='off'
              autoFocus
              aria-invalid={error !== null}
              aria-describedby={error ? 'assessment-code-error' : undefined}
            />
            {error && (
              <p
                id='assessment-code-error'
                role='alert'
                className='text-sm text-destructive'
              >
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type='submit' disabled={joining || !accessCode.trim()}>
              {joining ? 'Joining…' : 'Join'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
