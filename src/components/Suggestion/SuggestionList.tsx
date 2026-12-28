import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  selectSuggestions,
  suggestionKey,
  suggestionsSeen,
} from '@/redux/suggestionSlice'
import { SuggestionBody } from './SuggestionBody'

interface SuggestionListProps {
  /** Folded while a conversation is under way, so it stays the focus. */
  folded: boolean
}

/** What Ask DARE noticed on this page, inside its panel. */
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
      className='border-t border-border'
      data-testid='suggestion-list'
    >
      <CollapsibleTrigger className='flex w-full items-center justify-between px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'>
        {suggestions.length === 1
          ? '1 suggestion for this page'
          : `${suggestions.length} suggestions for this page`}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform',
            open && 'rotate-180'
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className='max-h-56 space-y-2 overflow-y-auto px-3 pb-3'>
          {suggestions.map((suggestion) => (
            <li
              key={suggestionKey(suggestion)}
              className='rounded-lg border border-border bg-card p-3'
            >
              <SuggestionBody suggestion={suggestion} />
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
