import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircleQuestion } from 'lucide-react'
import { HUB_BUTTON_ID, hopHub } from '@/lib/hubMotion'
import { cn } from '@/lib/utils'
import { openHub } from '@/redux/asyncThunks/askDare'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  selectIsHubOn,
  selectRunningJob,
  selectUnseenNews,
} from '@/redux/hubSelectors'
import { selectHasUnseenSuggestions } from '@/redux/suggestionSlice'

const MAX_COUNT = 9

/**
 * The one control that calls the user: a red count for what happened, a quiet dot
 * for a tip about the page, and a ring that fills while a job runs.
 */
export const HubButton = () => {
  const dispatch = useAppDispatch()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const isOpen = useAppSelector((state) => state.feedback.isOpen)
  const isOn = useAppSelector(selectIsHubOn)
  const unseen = useAppSelector(selectUnseenNews).length
  const count = isOn ? unseen : 0
  const hasTip = useAppSelector(selectHasUnseenSuggestions)
  const jobProgress = useAppSelector(selectRunningJob)?.progress ?? null
  const arrivals = useAppSelector((state) => state.notification.arrivals)
  const greeted = useRef(arrivals)

  useEffect(() => {
    if (greeted.current === arrivals) return
    greeted.current = arrivals
    if (isOn && !isOpen && buttonRef.current) hopHub(buttonRef.current)
  }, [arrivals, isOn, isOpen])

  const news = count > 0 ? `, ${count} new` : hasTip ? ', a new tip' : ''

  return (
    <button
      ref={buttonRef}
      id={HUB_BUTTON_ID}
      type='button'
      onClick={() => dispatch(openHub())}
      aria-label={`Ask DARE${news}`}
      aria-expanded={isOpen}
      className={cn(
        'relative flex h-11 w-11 press items-center justify-center rounded-full bg-dare-gradient text-white shadow-md shadow-black/25 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        // The sidebar slides over it.
        isOpen && 'invisible'
      )}
    >
      <MessageCircleQuestion className='h-5 w-5' aria-hidden />

      {isOn && jobProgress !== null && (
        <svg
          viewBox='0 0 52 52'
          className='pointer-events-none absolute -inset-1 -rotate-90 fill-none stroke-[2.5]'
          aria-hidden
        >
          <circle cx='26' cy='26' r='24.5' className='stroke-border' />
          <circle
            cx='26'
            cy='26'
            r='24.5'
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 - Math.max(jobProgress, 4)}
            strokeLinecap='round'
            className='stroke-dare duration-700 ease-out motion-safe:transition-[stroke-dashoffset]'
          />
        </svg>
      )}

      <AnimatePresence>
        {count > 0 && <Count key='count' value={count} />}
        {count === 0 && hasTip && (
          <motion.span
            key='tip'
            data-testid='suggestion-dot'
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className='absolute top-0 right-0 h-3 w-3 rounded-full bg-foreground ring-2 ring-background'
          />
        )}
      </AnimatePresence>
    </button>
  )
}

/** Pops on at the top of the button's hop; a new number rolls in from below. */
const Count = ({ value }: { value: number }) => {
  const label = value > MAX_COUNT ? `${MAX_COUNT}+` : `${value}`
  return (
    <motion.span
      data-testid='news-count'
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0, transition: { duration: 0.12 } }}
      transition={{ type: 'spring', stiffness: 520, damping: 17, delay: 0.24 }}
      className='absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center overflow-hidden rounded-full bg-dare px-1 text-[11px] font-bold text-dare-foreground tabular-nums ring-2 ring-background'
    >
      <AnimatePresence initial={false} mode='popLayout'>
        <motion.span
          key={label}
          initial={{ y: 16 }}
          animate={{ y: 0 }}
          exit={{ y: -16 }}
          transition={{ type: 'spring', stiffness: 500, damping: 28 }}
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  )
}
