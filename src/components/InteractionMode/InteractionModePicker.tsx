import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { updateConversation } from '@/redux/asyncThunks/conversation'
import { selectInteractionMode } from '@/redux/conversationSlice'
import type { Conversation } from '@/redux/types/conversation'
import { selectDefaultInteractionMode } from '@/redux/userSlice'
import { CHAT_SETTINGS_PATH } from '@/routes/paths'
import { INTERACTION_MODE_LABELS } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import { ApprovedTools } from './ApprovedTools'
import { InteractionModeIcon } from './InteractionModeIcon'
import { InteractionModeOptions } from './InteractionModeOptions'

/** Shows the open chat's mode in the composer and changes it for this chat. */
export const InteractionModePicker = () => {
  const dispatch = useAppDispatch()
  const conversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const mode = useAppSelector(selectInteractionMode)
  const defaultMode = useAppSelector(selectDefaultInteractionMode)
  const approvedTools = conversation?.approvedTools ?? []
  const overridden = !!conversation?.interactionMode

  // The control shows only what the server saved: it decides what may run.
  const save = async (
    updates: Partial<Pick<Conversation, 'interactionMode' | 'approvedTools'>>
  ) => {
    if (!conversation) return
    const result = await dispatch(
      updateConversation({
        conversationId: conversation.conversationId,
        updates,
      })
    )
    if (updateConversation.rejected.match(result))
      toast.error("Couldn't change this chat's mode. Please try again.")
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          data-tour='interaction-mode'
          variant='ghost'
          size='sm'
          disabled={!conversation}
          className='shrink-0 gap-1 rounded-lg px-2.5 py-1.5 text-muted-foreground'
          title='AI interaction mode'
          aria-label={`AI interaction mode: ${INTERACTION_MODE_LABELS[mode]}`}
        >
          <InteractionModeIcon mode={mode} className='h-4 w-4' />
          <span className='hidden @lg:inline'>
            {INTERACTION_MODE_LABELS[mode]}
          </span>
          <ChevronDown className='h-3 w-3 opacity-60' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className='w-80 rounded-xl border border-border bg-popover p-3 shadow-2xl'
        align='start'
      >
        <p className='text-sm font-semibold text-foreground'>
          Mode for this chat
        </p>
        <p className='mb-2 text-xs text-muted-foreground'>
          Switching applies from the next step, even while a reply is running.
        </p>
        <InteractionModeOptions
          value={mode}
          onChange={(interactionMode) => save({ interactionMode })}
        />
        {approvedTools.length > 0 && (
          <div className='mt-3 border-t border-border pt-3'>
            <ApprovedTools
              toolNames={approvedTools}
              onRemove={(toolName) =>
                save({
                  approvedTools: approvedTools.filter(
                    (name) => name !== toolName
                  ),
                })
              }
            />
          </div>
        )}
        <div className='mt-3 flex items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground'>
          {overridden ? (
            <button
              type='button'
              onClick={() => save({ interactionMode: null })}
              className='cursor-pointer rounded font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
            >
              Use my default ({INTERACTION_MODE_LABELS[defaultMode]})
            </button>
          ) : (
            <span>Following your default</span>
          )}
          <Link to={CHAT_SETTINGS_PATH} className='hover:underline'>
            Change default
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
