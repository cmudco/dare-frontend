import { useId } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  INTERACTION_MODE_OPTIONS,
  type InteractionMode,
} from '@/utils/constants/interactionMode'
import { InteractionModeIcon } from './InteractionModeIcon'

interface InteractionModeOptionsProps {
  value: InteractionMode
  onChange: (mode: InteractionMode) => void
  disabled?: boolean
}

/** The three modes, each with what it means in one sentence. */
export const InteractionModeOptions = ({
  value,
  onChange,
  disabled = false,
}: InteractionModeOptionsProps) => {
  const name = useId()
  return (
    <fieldset disabled={disabled} className='space-y-1'>
      <legend className='sr-only'>AI interaction mode</legend>
      {INTERACTION_MODE_OPTIONS.map((option) => {
        const selected = option.value === value
        return (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
              selected ? 'bg-primary/10' : 'hover:bg-accent',
              disabled && 'cursor-default opacity-60'
            )}
          >
            <input
              type='radio'
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className='sr-only'
            />
            <InteractionModeIcon
              mode={option.value}
              className={cn(
                'mt-0.5 h-4 w-4 shrink-0',
                selected ? 'text-primary' : 'text-muted-foreground'
              )}
            />
            <span className='min-w-0 flex-1'>
              <span className='block text-sm font-medium text-foreground'>
                {option.label}
              </span>
              <span className='block text-xs text-muted-foreground'>
                {option.description}
              </span>
            </span>
            {selected && (
              <Check className='mt-0.5 h-4 w-4 shrink-0 text-primary' />
            )}
          </label>
        )
      })}
    </fieldset>
  )
}
