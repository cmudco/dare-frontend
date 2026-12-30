import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { hubCardClass } from '@/constants/assistant'
import { cn } from '@/lib/utils'
import { CardFace } from './CardFace'
import { PillButton } from './PillButton'

const CARDS_SHOWN = 3
const SWIPE_DISTANCE = 90

/** Which way the front card leaves; `stays` gives its place to what follows. */
type Exit = 'left' | 'right' | 'stays'

const variants: Variants = {
  arriving: { opacity: 0, y: 26, scale: 0.94 },
  placed: (depth: number) => ({
    opacity: 1,
    y: depth * 10,
    scale: 1 - depth * 0.05,
    transition: { type: 'spring', stiffness: 420, damping: 32 },
  }),
  leaving: (exit: Exit) =>
    exit === 'stays'
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          x: exit === 'left' ? -340 : 340,
          rotate: exit === 'left' ? -9 : 9,
          transition: { duration: 0.23, ease: 'easeIn' },
        },
}

export interface DeckCard {
  id: string | number
  icon: ReactNode
  title: string
  text: string
  /** The way out; a swipe does the same. */
  asideLabel: string
  onSetAside: () => void
  /** The step the card is about. */
  step?: { label: string; onTake: () => void }
  /** Its step is under way, so it can no longer be put aside. */
  isBusy?: boolean
  /** Beside the count, at the top right. */
  extra?: ReactNode
}

interface CardDeckProps {
  cards: DeckCard[]
  testId: string
}

/** Decisions for the user, one card at a time with the next ones behind it. */
export const CardDeck = ({ cards, testId }: CardDeckProps) => {
  const [exit, setExit] = useState<Exit>('left')

  const setAside = (card: DeckCard, way: Exit) => {
    setExit(way)
    card.onSetAside()
  }

  const face = (card: DeckCard) => {
    const { icon, title, text, asideLabel, step, isBusy, extra } = card
    return (
      <CardFace
        icon={icon}
        corner={
          <>
            {cards.length > 1 && `1 of ${cards.length}`}
            {extra}
          </>
        }
        title={title}
        footer={
          <>
            <PillButton
              disabled={isBusy}
              onClick={() => setAside(card, 'left')}
            >
              {asideLabel}
            </PillButton>
            {step && (
              <PillButton
                main
                disabled={isBusy}
                onClick={() => {
                  setExit('stays')
                  step.onTake()
                }}
              >
                {isBusy && <Loader2 className='h-4 w-4 animate-spin' />}
                {step.label}
              </PillButton>
            )}
          </>
        }
      >
        <p className='mt-1 text-sm leading-relaxed break-words text-muted-foreground'>
          {text}
        </p>
      </CardFace>
    )
  }

  return (
    <div
      className={cn('relative', cards.length > 1 && 'mb-5')}
      data-testid={testId}
    >
      <AnimatePresence initial={false} mode='popLayout' custom={exit}>
        {cards.slice(0, CARDS_SHOWN).map((card, depth) => {
          const isFront = depth === 0
          return (
            <motion.article
              key={card.id}
              aria-label={card.title}
              aria-hidden={!isFront}
              custom={depth}
              variants={variants}
              initial='arriving'
              animate='placed'
              exit='leaving'
              drag={isFront && !card.isBusy && 'x'}
              dragSnapToOrigin
              onDragEnd={(_, { offset }) => {
                if (Math.abs(offset.x) > SWIPE_DISTANCE)
                  setAside(card, offset.x < 0 ? 'left' : 'right')
              }}
              style={{ zIndex: CARDS_SHOWN - depth, originY: 1 }}
              className={cn(
                hubCardClass,
                isFront
                  ? 'relative cursor-grab active:cursor-grabbing'
                  : 'absolute inset-0'
              )}
            >
              {isFront && face(card)}
            </motion.article>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
