import { BellOff, Lightbulb } from 'lucide-react'
import { CardDeck } from '@/components/Assistant/CardDeck'
import { cardIconClass } from '@/components/Assistant/CardFace'
import { CornerButton } from '@/components/Assistant/CornerButton'
import { useAppSelector } from '@/redux/hooks'
import { suggestionKey } from '@/redux/suggestionSlice'
import type { Suggestion } from '@/schemas/suggestion'
import { useSuggestionActions } from './useSuggestionActions'

/** What Ask DARE noticed, each with its step and the ways to turn it down. */
export const SuggestionDeck = ({
  suggestions,
}: {
  suggestions: Suggestion[]
}) => {
  const { accept, dismiss, mute } = useSuggestionActions()
  const preparing = useAppSelector((state) => state.suggestion.preparing)

  return (
    <CardDeck
      testId='suggestions'
      cards={suggestions.map((suggestion) => {
        const key = suggestionKey(suggestion)
        const isBusy = preparing === key
        return {
          id: key,
          icon: <Lightbulb className={cardIconClass} aria-hidden />,
          title: suggestion.title,
          text: suggestion.detail,
          asideLabel: 'Not now',
          onSetAside: () => void dismiss(suggestion),
          step: {
            label: suggestion.action.label,
            onTake: () => void accept(suggestion),
          },
          isBusy,
          extra: (
            <CornerButton
              label="Don't suggest this again"
              onClick={() => void mute(suggestion)}
              disabled={isBusy}
            >
              <BellOff aria-hidden />
            </CornerButton>
          ),
        }
      })}
    />
  )
}
