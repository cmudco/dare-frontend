import type { ReactNode } from 'react'
import { Check } from 'lucide-react'

/** The picture on a card of Ask DARE. */
export const cardIconClass = 'h-7 w-7 shrink-0 fill-current/15 stroke-[1.6]'

interface CardFaceProps {
  icon: ReactNode
  /** At the top right. */
  corner?: ReactNode
  title: string
  children?: ReactNode
  /** The buttons, the way out first. */
  footer?: ReactNode
}

/** The inside of every card of Ask DARE: what it is about, then the decision. */
export const CardFace = ({
  icon,
  corner,
  title,
  children,
  footer,
}: CardFaceProps) => (
  <>
    <div className='mb-3 flex items-start justify-between'>
      {icon}
      <span className='flex items-center gap-0.5 text-xs text-muted-foreground'>
        {corner}
      </span>
    </div>
    <h3 className='text-base leading-snug font-bold break-words'>{title}</h3>
    {children}
    {footer && <div className='mt-4 flex items-center gap-2'>{footer}</div>}
  </>
)

/** What became of a card, in place of the button that did it. */
export const CardNote = ({
  isDone = false,
  children,
}: {
  isDone?: boolean
  children: ReactNode
}) => (
  <span className='mr-auto flex items-center gap-1 text-xs text-muted-foreground'>
    {isDone && <Check className='h-3 w-3' aria-hidden />}
    {children}
  </span>
)
