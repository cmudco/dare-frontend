import { Switch } from '@/components/ui/switch'
import { useManualTools } from '@/hooks/useManualTools'
import { useProviderToolSupport } from '@/hooks/useProviderToolSupport'
import { selectSelectedPickerEntry } from '@/redux/conversationSlice'
import { useAppSelector } from '@/redux/hooks'
import { ProviderTool } from '@/utils/constants/interactionMode'

const TOOLS: Record<ProviderTool, { label: string; hint: string }> = {
  [ProviderTool.WEB_SEARCH]: {
    label: 'Web Search',
    hint: 'Look things up online',
  },
  [ProviderTool.WEB_FETCH]: {
    label: 'Web Fetch',
    hint: 'Open the links you paste',
  },
  [ProviderTool.CODE_SANDBOX]: {
    label: 'Code sandbox',
    hint: 'Run Python on your files',
  },
}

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
          const { label, hint } = TOOLS[tool]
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
