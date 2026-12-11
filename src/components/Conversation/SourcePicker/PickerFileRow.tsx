import React from 'react'
import { Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import SourceCheck from '@/components/Conversation/SourceCheck'
import type { MyFile } from '@/redux/types/files'
import { FileStatus } from '@/utils/constants/file'
import { getStatusDisplay } from '@/utils/constants/files'

import { sourceLabel, unreadyNote } from './pickerUtils'

interface PickerFileRowProps {
  file: MyFile
  /** Whether this tab can use the file: searching needs an index. */
  ready: boolean
  checked: boolean
  highlight?: boolean
  icon: React.ReactNode
  shared: boolean
  extra?: React.ReactNode
  onToggle: (file: MyFile) => void
}

const PickerFileRow: React.FC<PickerFileRowProps> = ({
  file,
  ready,
  checked,
  highlight = false,
  icon,
  shared,
  extra,
  onToggle,
}) => {
  // A ticked file that later failed must still be untickable.
  const clickable = ready || checked
  const note = ready ? null : unreadyNote(file)
  const stored = file.status === FileStatus.STORED
  return (
    <div
      onClick={() => clickable && onToggle(file)}
      aria-disabled={!clickable}
      className={`flex items-center rounded-md p-2 ${
        clickable
          ? 'cursor-pointer hover:bg-accent hover:text-accent-foreground'
          : 'cursor-not-allowed'
      }`}
    >
      <span
        className={`flex shrink-0 items-center ${ready ? '' : 'opacity-50'}`}
      >
        <SourceCheck checked={checked} />
        {icon}
      </span>
      <div className='min-w-0 flex-1'>
        <span
          className={`text-sm ${!ready ? 'text-muted-foreground' : highlight ? 'text-primary' : 'text-foreground'}`}
        >
          {file.name}
          {ready && file.parserName && (
            <span className='ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground'>
              {sourceLabel(file.name ?? '', file.parserName)}
            </span>
          )}
        </span>
        {note && (
          <p className='mt-0.5 line-clamp-2 text-xs text-muted-foreground'>
            {note}{' '}
            <Link
              to={stored ? '/files' : '/files?in=attention'}
              onClick={(event) => event.stopPropagation()}
              className='text-primary underline-offset-2 hover:underline'
            >
              {stored ? 'Index in Sources' : 'Fix in Sources'}
            </Link>
          </p>
        )}
      </div>
      {extra}
      {!ready && (
        <span className='ml-2 shrink-0'>
          {getStatusDisplay(file.status, undefined, file.processingStage)}
        </span>
      )}
      {shared && (
        <Users className='ml-2 h-3.5 w-3.5 text-amber-600 dark:text-amber-400' />
      )}
    </div>
  )
}

export default PickerFileRow
