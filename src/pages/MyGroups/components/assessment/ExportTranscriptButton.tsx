import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { exportAssessmentTranscript } from '@/redux/asyncThunks/assessment'
import { useAppDispatch } from '@/redux/hooks'
import { toast } from '@/utils/toast'

interface ExportTranscriptButtonProps {
  groupId: number
  /** Leave out to export every student. */
  studentId?: number
}

/** Downloads the assessment transcript as a CSV named after the exam, student and date. */
const ExportTranscriptButton = ({
  groupId,
  studentId,
}: ExportTranscriptButtonProps) => {
  const dispatch = useAppDispatch()
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    try {
      await dispatch(
        exportAssessmentTranscript({ groupId, studentId })
      ).unwrap()
    } catch (rejection) {
      toast.error(rejection as string)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Button
      variant='outline'
      size='sm'
      onClick={handleExport}
      disabled={exporting}
    >
      <Download className='mr-1.5 h-3.5 w-3.5' aria-hidden />
      {exporting ? 'Exporting…' : 'Export CSV'}
    </Button>
  )
}

export default ExportTranscriptButton
