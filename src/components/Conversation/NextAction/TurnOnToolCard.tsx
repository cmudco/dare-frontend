import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useManualTools } from '@/hooks/useManualTools'
import { useProviderToolSupport } from '@/hooks/useProviderToolSupport'
import { regenerateSocketResponse } from '@/redux/asyncThunks/socketMessages'
import {
  selectInteractionMode,
  selectSelectedPickerEntry,
} from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  InteractionMode,
  PROVIDER_TOOL_COPY,
  type ProviderTool,
} from '@/utils/constants/interactionMode'
import { toast } from '@/utils/toast'
import { NextActionFrame } from './NextActionFrame'

interface TurnOnToolCardProps {
  messageId: string
  tool: ProviderTool
  disabled: boolean
  onDismiss: () => void
}

/** Turns on the tool a Manual reply had to do without, and asks again. */
export const TurnOnToolCard = ({
  messageId,
  tool,
  disabled,
  onDismiss,
}: TurnOnToolCardProps) => {
  const dispatch = useAppDispatch()
  const [turningOn, setTurningOn] = useState(false)
  const mode = useAppSelector(selectInteractionMode)
  const model = useAppSelector(selectSelectedPickerEntry)
  const walletMeta = useAppSelector(
    (state) => state.conversation.activeWalletMeta
  )
  const support = useProviderToolSupport(model, walletMeta).find(
    (entry) => entry.tool === tool
  )
  const { manualTools, setManualTool } = useManualTools()
  const { label, without } = PROVIDER_TOOL_COPY[tool]
  const usable = !!support && !support.disabledReason
  const isOn = manualTools.includes(tool)
  if (mode !== InteractionMode.MANUAL) return null

  const turnOnAndRetry = async () => {
    setTurningOn(true)
    const isSaved = isOn || (await setManualTool(tool, true))
    if (isSaved) {
      const result = await dispatch(regenerateSocketResponse({ messageId }))
      if (regenerateSocketResponse.rejected.match(result))
        toast.error("Couldn't ask again. Try again in a moment.")
    }
    setTurningOn(false)
  }

  return (
    <NextActionFrame
      hint={
        usable
          ? without
          : (support?.disabledReason ?? "The selected model can't use it.")
      }
      title={
        isOn
          ? `${label} is on now. Ask again to use it.`
          : `This needs ${label}, which is off`
      }
    >
      {usable && (
        <Button
          size='sm'
          className='h-8'
          disabled={disabled || turningOn}
          onClick={turnOnAndRetry}
        >
          {turningOn && <Loader2 className='animate-spin' />}
          {isOn ? 'Ask again' : 'Turn on and retry'}
        </Button>
      )}
      <Button
        size='sm'
        variant='outline'
        className='h-8'
        disabled={disabled || turningOn}
        onClick={onDismiss}
      >
        Keep this answer
      </Button>
    </NextActionFrame>
  )
}
