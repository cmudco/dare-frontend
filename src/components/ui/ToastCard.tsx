import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertCircle, Info, X } from 'lucide-react'
import { useOpenLink } from '@/hooks/useOpenLink'
import { sendToHub } from '@/lib/hubMotion'
import { speedLines } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'
import { askAboutMessage, askWhatHappened } from '@/redux/asyncThunks/askDare'
import { markNewsAsReadThunk } from '@/redux/asyncThunks/notification'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { ToastItem } from '@/stores/ui/toastStore'
import { Button } from './button'

// Time to read an error and reach its button.
const ERROR_VISIBLE_MS = 8_000

const mainPill =
  'h-8 rounded-full bg-foreground px-3.5 text-[13px] font-semibold text-background hover:bg-foreground/85'

// As a card lands, speed lines trail behind it.
const playLanding = (card: HTMLDivElement) =>
  setTimeout(() => {
    const box = card.getBoundingClientRect()
    speedLines(box.right + 4, box.top + box.height / 2, { direction: 0 })
  }, 250)

interface ToastCardProps {
  toast: ToastItem
  /** Behind the front card of the stack: only its edge shows. */
  isBehind: boolean
  /** The user is on the stack, so nothing leaves it. */
  isHeld: boolean
  onClose: (id: string) => void
  /** The user closed or took the card, so its button had the focus. */
  onDone: () => void
}

/** Something that needs the user; a problem can be taken to Ask DARE from here. */
export const ToastCard = ({
  toast,
  isBehind,
  isHeld,
  onClose,
  onDone,
}: ToastCardProps) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()
  const { pathname } = useLocation()
  const canAsk = !useAppSelector(selectIsAssessmentLocked)
  const iconRef = useRef<SVGSVGElement>(null)

  const { id, type, title, message, link, actionLabel, notificationId } = toast
  const Icon = type === 'error' ? AlertCircle : Info
  // A known step needs no explaining.
  const canExplain = type === 'error' && !actionLabel && canAsk
  const canOpen = link !== undefined && link !== pathname
  const visibleMs = toast.duration ?? ERROR_VISIBLE_MS

  // It waits in Ask DARE when nobody takes it.
  useEffect(() => {
    if (isHeld) return
    const timer = setTimeout(() => {
      if (notificationId !== undefined && iconRef.current)
        sendToHub(iconRef.current)
      onClose(id)
    }, visibleMs)
    return () => clearTimeout(timer)
  }, [id, notificationId, isHeld, visibleMs, onClose])

  const close = () => {
    onDone()
    onClose(id)
  }

  const explain = () => {
    close()
    if (notificationId === undefined) dispatch(askAboutMessage(message))
    else dispatch(askWhatHappened(notificationId))
  }

  const open = () => {
    close()
    if (notificationId !== undefined)
      void dispatch(markNewsAsReadThunk([notificationId]))
    if (link) openLink(link)
  }

  return (
    <div
      role='status'
      aria-live='polite'
      aria-hidden={isBehind}
      data-testid='toast'
      className={cn(
        'flex w-96 max-w-full gap-3 rounded-[20px] border border-foreground/12 bg-card p-3.5 pl-4 text-card-foreground shadow-lg motion-safe:animate-toast-in',
        title ? 'items-start' : 'items-center',
        isBehind && 'h-full overflow-hidden *:invisible'
      )}
      onAnimationStart={(event) => {
        if (event.target === event.currentTarget)
          playLanding(event.currentTarget)
      }}
    >
      <Icon
        ref={iconRef}
        className={cn(
          'h-6 w-6 shrink-0 fill-current/15 stroke-[1.7]',
          type === 'error' && 'text-destructive'
        )}
        aria-hidden
      />
      <div className='min-w-0 flex-1 text-sm leading-5'>
        {title && <p className='font-semibold break-words'>{title}</p>}
        <p
          className={cn(
            'break-words whitespace-pre-line',
            title && 'mt-0.5 text-[13px] leading-relaxed text-muted-foreground'
          )}
        >
          {title && canExplain ? 'Want me to look into it?' : message}
        </p>
        {(canExplain || canOpen) && (
          <div className='mt-2.5 flex items-center gap-1.5'>
            {canExplain && (
              <Button size='sm' className={mainPill} onClick={explain}>
                {title ? 'See why' : 'Ask DARE'}
              </Button>
            )}
            {canOpen && (
              <Button
                size='sm'
                variant={actionLabel ? 'default' : 'ghost'}
                className={
                  actionLabel ? mainPill : 'h-8 rounded-full px-3.5 text-[13px]'
                }
                onClick={open}
              >
                {actionLabel ?? 'Open'}
              </Button>
            )}
          </div>
        )}
      </div>
      <button
        type='button'
        className='-mt-1 -mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted'
        aria-label='Dismiss'
        onClick={close}
      >
        <X className='h-4 w-4' />
      </button>
    </div>
  )
}
