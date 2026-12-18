import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/utils/toast'

interface AssessmentJoinCodeProps {
  code: string
}

/** The code students outside the group enter to join, ready to copy. */
const AssessmentJoinCode = ({ code }: AssessmentJoinCodeProps) => {
  const [copied, setCopied] = useState(false)

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('Could not copy the code')
    }
  }

  return (
    <div className='mt-3 flex flex-wrap items-center gap-3 rounded-md border bg-muted/50 px-4 py-3'>
      <div className='min-w-0 flex-1'>
        <p className='text-xs font-medium text-muted-foreground'>
          Join code for students outside the group
        </p>
        <p className='mt-0.5 font-mono text-lg font-semibold tracking-wide break-all text-foreground'>
          {code}
        </p>
      </div>
      <Button type='button' variant='outline' size='sm' onClick={copyCode}>
        {copied ? (
          <Check className='mr-1.5 h-3.5 w-3.5' aria-hidden />
        ) : (
          <Copy className='mr-1.5 h-3.5 w-3.5' aria-hidden />
        )}
        {copied ? 'Copied' : 'Copy code'}
      </Button>
    </div>
  )
}

export default AssessmentJoinCode
