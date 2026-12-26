import { BellOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppSelector } from '@/redux/hooks'
import { suggestionKey } from '@/redux/suggestionSlice'
import type { Suggestion } from '@/schemas/suggestion'
import { useSuggestionActions } from './useSuggestionActions'

/** One suggestion: what was noticed, its step, and the ways to turn it down. */
export const SuggestionBody = ({ suggestion }: { suggestion: Suggestion }) => {
  const { accept, dismiss, mute } = useSuggestionActions()
  const preparing = useAppSelector((state) => state.suggestion.preparing)
  const busy = preparing !== null

  return (
    <>
      <p className='text-sm font-medium text-foreground'>{suggestion.title}</p>
      <p className='mt-0.5 text-xs leading-relaxed text-muted-foreground'>
        {suggestion.detail}
      </p>
      <div className='mt-2 flex items-center gap-1'>
        <Button
          size='sm'
          className='h-8 rounded-full bg-foreground px-3.5 text-xs font-semibold text-background hover:bg-foreground/85'
          onClick={() => accept(suggestion)}
          disabled={busy}
        >
          {preparing === suggestionKey(suggestion) && (
            <Loader2 className='h-3 w-3 animate-spin' />
          )}
          {suggestion.action.label}
        </Button>
        <Button
          size='sm'
          variant='ghost'
          className='h-8 rounded-full px-3 text-xs text-muted-foreground'
          onClick={() => dismiss(suggestion)}
          disabled={busy}
        >
          Not now
        </Button>
        <Button
          size='icon'
          variant='ghost'
          className='ml-auto h-7 w-7 text-muted-foreground'
          onClick={() => mute(suggestion)}
          disabled={busy}
          aria-label="Don't suggest this again"
          title="Don't suggest this again"
        >
          <BellOff className='h-3.5 w-3.5' />
        </Button>
      </div>
    </>
  )
}
