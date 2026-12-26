import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useOpenLink } from '@/hooks/useOpenLink'
import { sendToHub } from '@/lib/hubMotion'
import { speedLines, ticks } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'
import { askAboutMessage, openNews } from '@/redux/asyncThunks/askDare'
import { markNewsAsReadThunk } from '@/redux/asyncThunks/notification'
import { selectIsNewsOnScreen } from '@/redux/hubSelectors'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { ToastItem } from '@/stores/ui/toastStore'
import { Button } from './button'
import { Progress } from './progress'

const VISIBLE_MS = 3_000
// Time to read an error and reach its button.
const ERROR_VISIBLE_MS = 8_000

const LOOKS = {
  success: {
    Icon: CheckCircle2,
    color: 'text-emerald-600 dark:text-emerald-400',
  },
  error: { Icon: AlertCircle, color: 'text-destructive' },
  info: { Icon: Info, color: 'text-primary' },
}

// As a toast lands, speed lines trail behind it; a success also throws ticks off its icon.
function playLanding(toast: HTMLDivElement, confirmed: boolean) {
  setTimeout(() => {
    const box = toast.getBoundingClientRect()
    speedLines(box.right + 4, box.top + box.height / 2, { direction: 0 })
    const icon = toast.firstElementChild?.getBoundingClientRect()
    if (confirmed && icon)
      ticks(icon.right, icon.top, { length: 6, distance: 9 })
  }, 250)
}

interface ToastCardProps {
  toast: ToastItem
  onClose: (id: string) => void
}

/** One message; a problem can be taken to Ask DARE from here. */
export const ToastCard = ({ toast, onClose }: ToastCardProps) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()
  const { pathname } = useLocation()
  const canAsk = !useAppSelector(selectIsAssessmentLocked)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const iconRef = useRef<SVGSVGElement>(null)

  const { id, type, title, message, link, progress, notificationId } = toast
  const { Icon, color } = LOOKS[type]
  const isProblem = type === 'error'
  const canOpen = link !== undefined && link !== pathname
  const isRunning = progress !== undefined
  const visibleMs =
    toast.duration ?? (isProblem ? ERROR_VISIBLE_MS : VISIBLE_MS)
  const held = hovered || focused
  const isListed = useAppSelector(
    (state) =>
      notificationId !== undefined &&
      selectIsNewsOnScreen(state, notificationId)
  )

  // The sidebar shows the same news now.
  useEffect(() => {
    if (isListed) onClose(id)
  }, [isListed, id, onClose])

  // A job's result gets its own time; its progress updates do not.
  useEffect(() => {
    if (held) return
    const timer = setTimeout(() => {
      if (notificationId !== undefined && iconRef.current)
        sendToHub(iconRef.current)
      onClose(id)
    }, visibleMs)
    return () => clearTimeout(timer)
  }, [id, notificationId, held, visibleMs, isRunning, onClose])

  /** The user dealt with it, so nothing need count it. */
  const settle = () => {
    onClose(id)
    if (notificationId !== undefined && !isRunning)
      void dispatch(markNewsAsReadThunk([notificationId]))
  }

  return (
    <div
      role='status'
      aria-live='polite'
      data-testid='toast'
      className={cn(
        'pointer-events-auto flex w-96 max-w-full gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-lg motion-safe:animate-toast-in',
        title ? 'items-start' : 'items-center'
      )}
      onAnimationStart={(event) => {
        if (event.target === event.currentTarget)
          playLanding(event.currentTarget, type === 'success')
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <Icon
        ref={iconRef}
        className={cn('h-5 w-5 shrink-0', color)}
        aria-hidden
      />
      <div className='min-w-0 flex-1 text-sm leading-5'>
        {title && <p className='font-medium break-words'>{title}</p>}
        <p
          className={cn(
            'break-words whitespace-pre-line',
            title && 'mt-0.5 text-xs leading-relaxed text-muted-foreground'
          )}
        >
          {message}
        </p>
        {isRunning && (
          <Progress value={progress} aria-label={title} className='mt-2 h-1' />
        )}
        {((isProblem && canAsk) || canOpen) && (
          <div className='mt-2 flex items-center gap-1'>
            {isProblem && canAsk && (
              <Button
                size='sm'
                variant={title ? 'default' : 'outline'}
                className='h-7 px-2.5 text-xs'
                onClick={() => {
                  onClose(id)
                  if (notificationId === undefined)
                    dispatch(askAboutMessage(message))
                  else void dispatch(openNews(notificationId))
                }}
              >
                Ask DARE
              </Button>
            )}
            {canOpen && (
              <Button
                size='sm'
                variant={isProblem ? 'ghost' : 'outline'}
                className='h-7 px-2.5 text-xs'
                onClick={() => {
                  settle()
                  openLink(link)
                }}
              >
                Open
              </Button>
            )}
          </div>
        )}
      </div>
      <button
        type='button'
        className='inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-muted'
        aria-label='Dismiss'
        onClick={settle}
      >
        <X className='h-4 w-4' />
      </button>
    </div>
  )
}
