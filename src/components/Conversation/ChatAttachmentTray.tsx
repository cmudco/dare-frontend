import React from 'react'
import { FileText, Loader2, X } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/redux/store'
import { detachChatFile } from '@/redux/asyncThunks/conversation'
import { toast } from '@/utils/toast'

/** Documents dropped into this chat, until the next message is sent. */
const ChatAttachmentTray: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const attachments = useSelector(
    (state: RootState) => state.conversation.chatAttachments
  )

  if (attachments.length === 0) return null

  const detach = (fileId: number, name: string) =>
    dispatch(detachChatFile(fileId))
      .unwrap()
      .catch(() => toast.error(`Couldn't remove “${name}”. Try again.`))

  return (
    <ul className='mb-3 flex flex-wrap gap-2 px-4' aria-label='Attached files'>
      {attachments.map(({ key, name, fileId }) => (
        <li
          key={key}
          className='flex max-w-64 items-center gap-2 rounded-lg border border-border bg-muted/50 py-1.5 pr-1.5 pl-2.5 text-sm'
        >
          {fileId === null ? (
            <Loader2 className='h-4 w-4 shrink-0 animate-spin text-muted-foreground' />
          ) : (
            <FileText className='h-4 w-4 shrink-0 text-muted-foreground' />
          )}
          <span className='min-w-0'>
            <span className='block truncate text-foreground'>{name}</span>
            <span className='block text-xs text-muted-foreground'>
              {fileId === null ? 'Uploading…' : 'Read in full'}
            </span>
          </span>
          {fileId !== null && (
            <button
              type='button'
              onClick={() => detach(fileId, name)}
              className='rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
              aria-label={`Stop reading ${name} in this chat`}
            >
              <X className='h-3.5 w-3.5' />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default ChatAttachmentTray
