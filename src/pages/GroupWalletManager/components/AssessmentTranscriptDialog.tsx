import { useEffect } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAssessmentTranscript } from '@/redux/asyncThunks/assessment'
import {
  selectAssessmentTranscript,
  selectAssessmentTranscriptStatus,
} from '@/redux/assessmentSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  TranscriptRole,
  type AssessmentParticipant,
  type TranscriptRow,
} from '@/redux/types/assessment'
import { formatMoment } from '@/utils/assessment'
import { cn } from '@/lib/utils'

interface AssessmentTranscriptDialogProps {
  groupId: number
  student: AssessmentParticipant
  onClose: () => void
}

interface TranscriptChat {
  conversationId: string
  title: string
  messages: TranscriptRow[]
}

/** Rows arrive ordered by chat, then time; this splits them at each chat. */
const groupByChat = (rows: TranscriptRow[]): TranscriptChat[] => {
  const chats: TranscriptChat[] = []
  for (const row of rows) {
    const current = chats[chats.length - 1]
    if (current?.conversationId === row.conversationId) {
      current.messages.push(row)
    } else {
      chats.push({
        conversationId: row.conversationId,
        title: row.conversationTitle,
        messages: [row],
      })
    }
  }
  return chats
}

const TranscriptMessage = ({ message }: { message: TranscriptRow }) => {
  const fromStudent = message.role === TranscriptRole.STUDENT
  return (
    <li
      className={cn(
        'rounded-lg border border-border p-3',
        fromStudent ? 'bg-muted' : 'bg-background'
      )}
    >
      <div className='mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
        <span className='font-semibold text-foreground'>
          {fromStudent ? 'Student' : message.model || 'Assistant'}
        </span>
        <span>{formatMoment(message.sentAt)}</span>
        {message.isEdited && <Badge variant='outline'>Edited</Badge>}
        {message.isRegenerated && <Badge variant='outline'>Regenerated</Badge>}
        {message.isDeleted && <Badge variant='destructive'>Deleted</Badge>}
      </div>
      <p className='text-sm break-words whitespace-pre-wrap'>{message.text}</p>
      {message.originalText && (
        <details className='mt-2 text-sm'>
          <summary className='cursor-pointer text-xs text-muted-foreground'>
            First version
          </summary>
          <p className='mt-1 break-words whitespace-pre-wrap text-muted-foreground'>
            {message.originalText}
          </p>
        </details>
      )}
    </li>
  )
}

/** One student's assessment chats, read-only. */
const AssessmentTranscriptDialog = ({
  groupId,
  student,
  onClose,
}: AssessmentTranscriptDialogProps) => {
  const dispatch = useAppDispatch()
  const rows = useAppSelector(selectAssessmentTranscript)
  const status = useAppSelector(selectAssessmentTranscriptStatus)

  useEffect(() => {
    dispatch(fetchAssessmentTranscript({ groupId, studentId: student.id }))
  }, [dispatch, groupId, student.id])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='flex max-h-[85vh] max-w-3xl flex-col'>
        <DialogHeader>
          <DialogTitle>{student.name || student.email}</DialogTitle>
          <DialogDescription>
            Chats made inside the assessment. Read-only.
          </DialogDescription>
        </DialogHeader>
        <div className='min-h-0 flex-1 space-y-6 overflow-y-auto pr-1'>
          {status === 'loading' && <Skeleton className='h-40 w-full' />}
          {status === 'failed' && (
            <p role='alert' className='text-sm text-destructive'>
              Could not load these chats. Close and open them again.
            </p>
          )}
          {status === 'succeeded' && rows.length === 0 && (
            <p className='text-sm text-muted-foreground'>
              This student has not sent a message.
            </p>
          )}
          {status === 'succeeded' &&
            groupByChat(rows).map((chat) => (
              <section key={chat.conversationId}>
                <h3 className='mb-2 text-sm font-semibold'>{chat.title}</h3>
                <ul className='space-y-2'>
                  {chat.messages.map((message, index) => (
                    <TranscriptMessage
                      key={`${message.sentAt}-${index}`}
                      message={message}
                    />
                  ))}
                </ul>
              </section>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AssessmentTranscriptDialog
