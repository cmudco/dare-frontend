import { Minus, Plus } from 'lucide-react'
import { MODEL_CONFIG } from '@/config/modelConfig'

const MIN = 1
const MAX = 20
const STEP =
  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40'

interface PassageStepperProps {
  value: number
  /** What the count applies to: each question, or each search the AI makes. */
  unit: string
  onChange: (value: number) => void
}

const PassageStepper = ({ value, unit, onChange }: PassageStepperProps) => {
  const set = (next: number) => onChange(Math.min(MAX, Math.max(MIN, next)))
  return (
    <div className='flex items-center justify-between gap-3'>
      <div>
        <p className='text-sm'>Passages</p>
        <p className='text-xs text-muted-foreground'>
          Per {unit}. {MODEL_CONFIG.maxContextSnippets} recommended.
        </p>
      </div>
      <div className='flex shrink-0 items-center rounded-md border border-border transition-colors focus-within:border-ring'>
        <button
          type='button'
          aria-label='Fewer passages'
          disabled={value <= MIN}
          onClick={() => set(value - 1)}
          className={STEP}
        >
          <Minus className='h-3.5 w-3.5' />
        </button>
        <input
          aria-label='Passages'
          inputMode='numeric'
          value={value}
          onFocus={(event) => event.target.select()}
          onChange={(event) =>
            set(Number(event.target.value.replace(/\D/g, '')))
          }
          className='h-8 w-8 bg-transparent text-center text-sm tabular-nums outline-none'
        />
        <button
          type='button'
          aria-label='More passages'
          disabled={value >= MAX}
          onClick={() => set(value + 1)}
          className={STEP}
        >
          <Plus className='h-3.5 w-3.5' />
        </button>
      </div>
    </div>
  )
}

export default PassageStepper
