import type { ReactNode } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { countFiles } from '@/utils/files'

export interface UploadFailure {
  files: File[]
  uploadedCount: number
  reason: string
}

interface UploadFailureNoticeProps {
  failure: UploadFailure
  children?: ReactNode
}

const UploadFailureNotice = ({
  failure: { files, uploadedCount, reason },
  children,
}: UploadFailureNoticeProps) => (
  <Alert variant='destructive'>
    <AlertTitle>
      {uploadedCount > 0 && `Uploaded ${countFiles(uploadedCount)}. `}
      {countFiles(files.length)} failed.
    </AlertTitle>
    <AlertDescription className='space-y-2'>
      <p>{reason}</p>
      <ul className='max-h-32 list-inside list-disc overflow-auto text-xs break-words'>
        {files.map((file, index) => (
          <li key={index}>{file.name}</li>
        ))}
      </ul>
      {children}
    </AlertDescription>
  </Alert>
)

export default UploadFailureNotice
