import { Switch } from '@/components/ui/switch'
import { useManualTools } from '@/hooks/useManualTools'
import { useProviderToolSupport } from '@/hooks/useProviderToolSupport'
import { selectSelectedPickerEntry } from '@/redux/conversationSlice'
import { useAppSelector } from '@/redux/hooks'
import { PROVIDER_TOOL_COPY } from '@/utils/constants/interactionMode'

/** Turns on, for this chat's Manual mode, what the AI would run without asking. */
export const ManualTools = () => {
  const model = useAppSelector(selectSelectedPickerEntry)
  const walletMeta = useAppSelector(
    (state) => state.conversation.activeWalletMeta
  )
  const support = useProviderToolSupport(model, walletMeta)
  const { manualTools, setManualTool } = useManualTools()
  if (support.length === 0) return null

  return (
    <div>
      <p className='text-xs font-medium text-foreground'>
        Off in Manual until you turn them on
      </p>
      <ul className='mt-1 space-y-1'>
        {support.map(({ tool, disabledReason }) => {
          const { label, hint } = PROVIDER_TOOL_COPY[tool]
          return (
            <li
              key={tool}
              className='flex items-center justify-between gap-3 py-0.5'
            >
              <span className='min-w-0 text-xs text-muted-foreground'>
                <span className='text-foreground'>{label}</span> ·{' '}
                {disabledReason ?? hint}
              </span>
              <Switch
                checked={!disabledReason && manualTools.includes(tool)}
                onCheckedChange={(on) => setManualTool(tool, on)}
                disabled={!!disabledReason}
                aria-label={label}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
