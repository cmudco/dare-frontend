import { useEffect } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAssessmentTranscript } from '@/redux/asyncThunks/assessment'
import {
  selectAssessmentTranscript,
  selectAssessmentTranscriptStatus,
} from '@/redux/assessmentSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type {
  AssessmentParticipant,
  TranscriptRow,
} from '@/redux/types/assessment'
import ExportTranscriptButton from './ExportTranscriptButton'
import TranscriptMessage from './TranscriptMessage'

interface AssessmentTranscriptSheetProps {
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

/** One student's assessment chats, read-only, in a panel beside the record. */
const AssessmentTranscriptSheet = ({
  groupId,
  student,
  onClose,
}: AssessmentTranscriptSheetProps) => {
  const dispatch = useAppDispatch()
  const rows = useAppSelector(selectAssessmentTranscript)
  const status = useAppSelector(selectAssessmentTranscriptStatus)

  useEffect(() => {
    dispatch(fetchAssessmentTranscript({ groupId, studentId: student.id }))
  }, [dispatch, groupId, student.id])

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl'
      >
        <SheetHeader className='border-b border-border p-6 pr-12'>
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div className='min-w-0 space-y-1.5'>
              <SheetTitle>{student.name || student.email}</SheetTitle>
              <SheetDescription>
                {student.name && `${student.email} · `}
                Chats made inside the assessment. Read-only.
              </SheetDescription>
            </div>
            <ExportTranscriptButton groupId={groupId} studentId={student.id} />
          </div>
        </SheetHeader>
        <div className='min-h-0 flex-1 space-y-6 overflow-y-auto p-6'>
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
      </SheetContent>
    </Sheet>
  )
}

export default AssessmentTranscriptSheet
