import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  selectSuggestionCard,
  suggestionCardClosed,
  suggestionKey,
} from '@/redux/suggestionSlice'
import type { Suggestion } from '@/schemas/suggestion'
import { SuggestionBody } from './SuggestionBody'
import { useSuggestionRefresh } from './useSuggestionRefresh'

// Long enough to read twice; an ignored card folds back into the dot.
const VISIBLE_MS = 15_000

/** One important suggestion beside the help button. It never takes focus. */
export const SuggestionCard = () => {
  useSuggestionRefresh()
  const suggestion = useAppSelector(selectSuggestionCard)
  // Anything else that asks for attention goes first.
  const blocked = useAppSelector(
    (state) =>
      state.feedback.isOpen ||
      state.conversationTour.showTour ||
      state.socket.sendRefusal !== null
  )
  const card = blocked ? null : suggestion
  return (
    <>
      <p role='status' className='sr-only'>
        {card && `Ask DARE suggests: ${card.title}`}
      </p>
      <AnimatePresence>
        {card && <OpenCard key={suggestionKey(card)} suggestion={card} />}
      </AnimatePresence>
    </>
  )
}

const OpenCard = ({ suggestion }: { suggestion: Suggestion }) => {
  const dispatch = useAppDispatch()
  const reduceMotion = useReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const held = hovered || focused

  useEffect(() => {
    if (held) return
    const timer = setTimeout(() => dispatch(suggestionCardClosed()), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [held, dispatch])

  const offset = reduceMotion ? 0 : 8
  return (
    <motion.div
      role='group'
      aria-label='Suggestion from Ask DARE'
      data-testid='suggestion-card'
      initial={{ opacity: 0, y: offset }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: offset, pointerEvents: 'none' }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') dispatch(suggestionCardClosed())
      }}
      className='absolute right-0 bottom-12 w-70 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-3.5 shadow-lg'
    >
      <SuggestionBody suggestion={suggestion} />
    </motion.div>
  )
}
