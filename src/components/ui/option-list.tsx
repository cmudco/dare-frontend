import { useId, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface OptionListItem<T extends string> {
  value: T
  label: string
  description: string
}

interface OptionListProps<T extends string> {
  legend: string
  options: OptionListItem<T>[]
  value: T
  onChange: (value: T) => void
  /** Drawn before each label; it receives the classes for its size and color. */
  renderIcon: (value: T, className: string) => ReactNode
  disabled?: boolean
}

/** A radio group whose options each explain themselves in one sentence. */
export const OptionList = <T extends string>({
  legend,
  options,
  value,
  onChange,
  renderIcon,
  disabled = false,
}: OptionListProps<T>) => {
  const name = useId()
  return (
    <fieldset disabled={disabled} className='space-y-1'>
      <legend className='sr-only'>{legend}</legend>
      {options.map((option) => {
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
            {renderIcon(
              option.value,
              cn(
                'mt-0.5 h-4 w-4 shrink-0',
                selected ? 'text-primary' : 'text-muted-foreground'
              )
            )}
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
