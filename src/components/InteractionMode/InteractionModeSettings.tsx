import { Card } from '@/components/ui/card'
import { updateUserProfile } from '@/redux/asyncThunks/user'
import { selectDefaultInteractionMode } from '@/redux/userSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { InteractionMode } from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import { InteractionModeOptions } from './InteractionModeOptions'

/** The user's default mode, for every chat without its own. */
export const InteractionModeSettings = () => {
  const dispatch = useAppDispatch()
  const mode = useAppSelector(selectDefaultInteractionMode)
  const saving = useAppSelector((state) => state.user.loading)

  const handleChange = async (interactionMode: InteractionMode) => {
    const result = await dispatch(updateUserProfile({ interactionMode }))
    if (updateUserProfile.rejected.match(result))
      toast.error("Couldn't save your default mode. Please try again.")
  }

  return (
    <Card className='border-border bg-card p-6'>
      <h3 className='text-lg font-semibold text-card-foreground'>
        AI Interaction Mode
      </h3>
      <p className='mt-1 mb-4 text-sm text-muted-foreground'>
        How much the AI may do on its own in your chats. A chat where you pick a
        mode keeps that one; every other chat follows this default. Ask DARE
        always asks before it changes anything.
      </p>
      <InteractionModeOptions
        value={mode}
        onChange={handleChange}
        disabled={saving}
      />
    </Card>
  )
}
