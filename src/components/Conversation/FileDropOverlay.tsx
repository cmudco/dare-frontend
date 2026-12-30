import React from 'react'
import { Upload } from 'lucide-react'

interface FileDropOverlayProps {
  isVisible: boolean
}

const FileDropOverlay: React.FC<FileDropOverlayProps> = ({ isVisible }) => {
  if (!isVisible) return null

  return (
    <div className='pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm'>
      <div className='flex animate-in flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-primary bg-card px-12 py-10 text-center duration-150 zoom-in-95'>
        <div className='flex h-12 w-12 items-center justify-center rounded-full bg-primary/10'>
          <Upload className='h-6 w-6 text-primary' />
        </div>
        <p className='text-lg font-semibold text-foreground'>Drop files here</p>
        <p className='max-w-xs text-sm text-muted-foreground'>
          Images go with your message. Documents are saved to your files and
          read in full in this chat.
        </p>
      </div>
    </div>
  )
}

export default FileDropOverlay
