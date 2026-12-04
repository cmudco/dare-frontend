import { useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import {
  exportAssessmentTranscript,
  fetchAssessmentParticipants,
} from '@/redux/asyncThunks/assessment'
import {
  selectAssessmentParticipants,
  selectAssessmentParticipantsStatus,
  selectAssessmentSettings,
} from '@/redux/assessmentSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { AssessmentParticipant } from '@/redux/types/assessment'
import { formatMoment } from '@/utils/assessment'
import { toast } from '@/utils/toast'
import AssessmentTranscriptDialog from './AssessmentTranscriptDialog'

interface AssessmentRecordProps {
  groupId: number
}

/** What each student did in the group's assessment, for its owner to read. */
const AssessmentRecord = ({ groupId }: AssessmentRecordProps) => {
  const dispatch = useAppDispatch()
  const hasAssessment =
    useAppSelector(selectAssessmentSettings(groupId)) !== null
  const participants = useAppSelector(selectAssessmentParticipants)
  const status = useAppSelector(selectAssessmentParticipantsStatus)
  const [reading, setReading] = useState<AssessmentParticipant | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (hasAssessment) dispatch(fetchAssessmentParticipants(groupId))
  }, [dispatch, groupId, hasAssessment])

  if (!hasAssessment) return null

  const handleExport = async () => {
    setExporting(true)
    try {
      await dispatch(exportAssessmentTranscript(groupId)).unwrap()
    } catch (rejection) {
      toast.error(rejection as string)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='space-y-1.5'>
            <CardTitle className='text-lg font-medium'>
              Assessment record
            </CardTitle>
            <CardDescription>
              Every chat students made inside the assessment, including messages
              they edited or deleted.
            </CardDescription>
          </div>
          <div className='flex gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => dispatch(fetchAssessmentParticipants(groupId))}
              disabled={status === 'loading'}
            >
              <RefreshCw className='mr-1.5 h-3.5 w-3.5' aria-hidden />
              Refresh
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={handleExport}
              disabled={exporting}
            >
              <Download className='mr-1.5 h-3.5 w-3.5' aria-hidden />
              {exporting ? 'Exporting…' : 'Export CSV'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {status === 'loading' && <Skeleton className='h-24 w-full' />}
        {status === 'failed' && (
          <p role='alert' className='text-sm text-destructive'>
            Could not load the students. Use Refresh to try again.
          </p>
        )}
        {status === 'succeeded' && participants.length === 0 && (
          <p className='text-sm text-muted-foreground'>
            Nobody takes part yet. Students in this group are added
            automatically; others join with the group&apos;s code.
          </p>
        )}
        {status === 'succeeded' && participants.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className='text-right'>Chats</TableHead>
                <TableHead className='text-right'>Messages sent</TableHead>
                <TableHead>Last message</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {participants.map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <div className='font-medium'>
                      {student.name || student.email}
                    </div>
                    {student.name && (
                      <div className='text-xs text-muted-foreground'>
                        {student.email}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>
                    {student.conversationCount}
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>
                    {student.messageCount}
                  </TableCell>
                  <TableCell>
                    {student.lastMessageAt
                      ? formatMoment(student.lastMessageAt)
                      : 'No messages yet'}
                  </TableCell>
                  <TableCell className='text-right'>
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={student.conversationCount === 0}
                      onClick={() => setReading(student)}
                    >
                      Read chats
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      {reading && (
        <AssessmentTranscriptDialog
          groupId={groupId}
          student={reading}
          onClose={() => setReading(null)}
        />
      )}
    </Card>
  )
}

export default AssessmentRecord
