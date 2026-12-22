import { useEffect } from 'react'
import { FolderIcon } from '@heroicons/react/24/outline'
import FileStatusPoller from '@/components/FileManager/FileStatusPoller'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  selectSourceCount,
  setSourcePickerOpen,
} from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import SourcePickerPanel from './SourcePickerPanel'

/** The folder button in the message box, and the picker it opens. */
const SourcePicker = () => {
  const dispatch = useAppDispatch()
  const open = useAppSelector((state) => state.conversation.sourcePickerOpen)
  const sourceCount = useAppSelector(selectSourceCount)
  const conversationId = useAppSelector(
    (state) => state.conversation.activeConversation?.conversationId
  )

  useEffect(() => {
    dispatch(setSourcePickerOpen(false))
  }, [conversationId, dispatch])

  return (
    <div data-tour='file-select' className='left-3 flex h-full items-center'>
      <FileStatusPoller />
      <Popover
        open={open}
        onOpenChange={(next) => dispatch(setSourcePickerOpen(next))}
      >
        <PopoverTrigger asChild>
          <Button
            variant='ghost'
            aria-label={
              sourceCount > 0
                ? `Choose sources, ${sourceCount} picked`
                : 'Choose sources'
            }
            className='h-9 min-w-9 gap-1 px-2 hover:bg-accent'
          >
            <FolderIcon className='!h-5 !w-5 text-muted-foreground' />
            {sourceCount > 0 && (
              <span className='text-xs text-muted-foreground tabular-nums'>
                {sourceCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label='Choose sources'
          align='start'
          side='top'
          sideOffset={8}
          collisionPadding={{ top: 72, bottom: 12, left: 12, right: 12 }}
          // The search box focuses itself.
          onOpenAutoFocus={(event) => event.preventDefault()}
          className='flex max-h-[var(--radix-popover-content-available-height)] w-[min(800px,calc(100vw-1.5rem))] flex-col overflow-hidden border-border p-0'
        >
          <SourcePickerPanel
            onDone={() => dispatch(setSourcePickerOpen(false))}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default SourcePicker
