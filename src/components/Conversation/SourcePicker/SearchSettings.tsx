import * as RadioGroup from '@radix-ui/react-radio-group'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import type { SearchSettings as Settings } from '@/redux/types/conversation'
import { RagMode } from '@/utils/constants/conversation'
import PassageStepper from './PassageStepper'
import { SEARCH_STYLES } from './searchStyles'

interface SearchSettingsProps {
  style: RagMode
  passages: number
  minimumMatch: number
  hasGraph: boolean
  onChange: (settings: Partial<Settings>) => void
}

/** How this chat searches its sources. */
const SearchSettings = ({
  style,
  passages,
  minimumMatch,
  hasGraph,
  onChange,
}: SearchSettingsProps) => (
  <div className='mx-2 mt-1 mb-2 space-y-4 border-b border-border pb-4'>
    <div>
      <RadioGroup.Root
        aria-label='Search style'
        value={style}
        onValueChange={(next) => onChange({ ragMode: next as RagMode })}
        className='flex rounded-md bg-muted p-0.5'
      >
        {Object.values(RagMode).map((mode) => (
          <RadioGroup.Item
            key={mode}
            value={mode}
            className={cn(
              'h-7 flex-auto cursor-pointer rounded-md px-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              'data-[state=checked]:bg-background data-[state=checked]:font-semibold data-[state=checked]:text-foreground data-[state=checked]:shadow-xs'
            )}
          >
            {SEARCH_STYLES[mode].label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <p className='mt-2 text-xs text-muted-foreground'>
        {SEARCH_STYLES[style].hint}
        {hasGraph &&
          style !== RagMode.GRAPH &&
          ' Your graph is searched like any other source.'}
      </p>
    </div>
    <PassageStepper
      value={passages}
      unit={style === RagMode.AGENTIC ? 'search' : 'question'}
      onChange={(next) => onChange({ maxContextSnippets: next })}
    />
    {style === RagMode.NAIVE && (
      <div>
        <div className='mb-3 flex items-baseline justify-between text-sm'>
          <span>Minimum match</span>
          <span className='text-xs text-muted-foreground tabular-nums'>
            {minimumMatch === 0 ? 'Off' : minimumMatch.toFixed(2)}
          </span>
        </div>
        <Slider
          aria-label='Minimum match'
          value={[minimumMatch]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={([next]) =>
            onChange({ documentSimilarityThreshold: next })
          }
        />
      </div>
    )}
  </div>
)

export default SearchSettings
