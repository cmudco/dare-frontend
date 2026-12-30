import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectSuggestions, suggestionsSeen } from '@/redux/suggestionSlice'
import { SuggestionDeck } from './SuggestionDeck'

interface SuggestionListProps {
  /** Folded while a conversation is under way or there is news to read first. */
  folded: boolean
}

/** What Ask DARE noticed, inside its panel. */
export const SuggestionList = ({ folded }: SuggestionListProps) => {
  const dispatch = useAppDispatch()
  const suggestions = useAppSelector(selectSuggestions)
  const [picked, setPicked] = useState<boolean | null>(null)
  const open = picked ?? !folded

  useEffect(() => {
    if (suggestions.length > 0) dispatch(suggestionsSeen())
  }, [suggestions, dispatch])

  if (suggestions.length === 0) return null
  return (
    <Collapsible
      open={open}
      onOpenChange={setPicked}
      className='flex min-h-0 flex-col border-t border-border'
      data-testid='suggestion-list'
    >
      <CollapsibleTrigger className='flex w-full shrink-0 items-center justify-between px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'>
        {suggestions.length === 1
          ? '1 thing worth a look'
          : `${suggestions.length} things worth a look`}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform',
            open && 'rotate-180'
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className='min-h-0 overflow-x-hidden overflow-y-auto px-3 pb-3'>
        <SuggestionDeck suggestions={suggestions} />
      </CollapsibleContent>
    </Collapsible>
  )
}
