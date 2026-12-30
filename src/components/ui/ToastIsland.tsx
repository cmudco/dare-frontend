import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info } from 'lucide-react'
import { useHold } from '@/hooks/useHold'
import { useOpenLink } from '@/hooks/useOpenLink'
import { sendToHub } from '@/lib/hubMotion'
import { cn } from '@/lib/utils'
import { markNewsAsReadThunk } from '@/redux/asyncThunks/notification'
import { selectIsNewsOnScreen, selectRunningJob } from '@/redux/hubSelectors'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { ToastItem } from '@/stores/ui/toastStore'
import { Progress } from './progress'

const VISIBLE_MS = 3_000

interface ToastIslandProps {
  toasts: ToastItem[]
  onClose: (id: string) => void
}

/** What went well or is under way, in one pill that opens when pointed at. A running
 * job stays in it as a small ring until it is done or hidden. */
export const ToastIsland = ({ toasts, onClose }: ToastIslandProps) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()
  const { pathname } = useLocation()
  const { isHeld, release, holdProps } = useHold()
  const [hiddenJob, setHiddenJob] = useState<number | null>(null)
  const iconRef = useRef<HTMLSpanElement>(null)

  const running = useAppSelector(selectRunningJob)
  const isAnnounced = useAppSelector(
    (state) =>
      running !== null && state.notification.poppedJobs.includes(running.id)
  )
  const isOnScreen = useAppSelector(
    (state) => running !== null && selectIsNewsOnScreen(state, running.id)
  )
  const job =
    running && isAnnounced && !isOnScreen && running.id !== hiddenJob
      ? running
      : null

  const newest = toasts[toasts.length - 1]
  const isJob = newest ? newest.progress !== undefined : job !== null
  const isMini = !newest && !isHeld
  const title = newest ? (newest.title ?? newest.message) : job?.title
  const message = newest ? newest.title && newest.message : job?.message
  const link = newest ? newest.link : job?.actionUrl
  const progress = newest?.progress ?? job?.progress ?? 0
  const visibleMs = Math.max(
    ...toasts.map(({ duration }) => duration ?? VISIBLE_MS)
  )
  const ids = toasts.map(({ id }) => id).join()

  useEffect(() => {
    if (!ids || isHeld) return
    const timer = setTimeout(() => {
      const isNews = toasts.some((toast) => toast.notificationId !== undefined)
      if (isNews && !isJob && iconRef.current) sendToHub(iconRef.current)
      toasts.forEach(({ id }) => onClose(id))
    }, visibleMs)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a job's progress must not restart its time
  }, [ids, isHeld, isJob, visibleMs, onClose])

  const isShown = newest !== undefined || job !== null
  useEffect(() => {
    if (!isShown) release()
  }, [isShown, release])

  /** The user has read it, so nothing need count it. */
  const settle = () => {
    if (job && isJob) setHiddenJob(job.id)
    const read = toasts.flatMap(({ notificationId, progress }) =>
      notificationId !== undefined && progress === undefined
        ? [notificationId]
        : []
    )
    toasts.forEach(({ id }) => onClose(id))
    if (read.length > 0) void dispatch(markNewsAsReadThunk(read))
    release()
  }

  const Icon = newest?.type === 'info' ? Info : CheckCircle2
  const several = toasts.length > 1
  const areReady = toasts.every(
    ({ type, notificationId }) => type === 'success' && notificationId
  )
  const hasMore = several || message || isJob

  const headline = several
    ? `${toasts.length} ${areReady ? 'things are ready' : 'updates'}`
    : title

  return (
    <>
      <p role='status' className='sr-only'>
        {newest && headline}
      </p>
      <AnimatePresence>
        {isShown && (
          <Pill holdProps={holdProps} isOpen={isHeld && !!hasMore}>
            <div className='flex min-h-11 items-center gap-2.5 pr-4.5 pl-3.5 font-semibold'>
              <span ref={iconRef}>
                {isJob ? (
                  <Ring progress={progress} />
                ) : (
                  <Icon
                    className={cn(
                      'h-5 w-5',
                      newest?.type !== 'info' && 'text-island-success'
                    )}
                    aria-hidden
                  />
                )}
              </span>
              <span
                className={cn(
                  'max-w-[min(420px,70vw)] text-sm',
                  isHeld ? 'py-2.5 break-words' : 'truncate'
                )}
              >
                {isMini ? `${progress}%` : headline}
              </span>
            </div>
            {isHeld && hasMore && (
              <div className='-mt-1 w-[min(380px,84vw)] pr-4 pb-4 pl-11 text-[13px]'>
                {several ? (
                  <ul className='space-y-1 opacity-75'>
                    {toasts.map((toast) => (
                      <li key={toast.id} className='break-words'>
                        {toast.title ?? toast.message}
                      </li>
                    ))}
                  </ul>
                ) : (
                  message && (
                    <p className='leading-relaxed break-words opacity-75'>
                      {message}
                    </p>
                  )
                )}
                {isJob && (
                  <Progress
                    value={progress}
                    aria-label={title}
                    className='mt-2.5 h-1 bg-island-foreground/20 [&>*]:bg-island-foreground'
                  />
                )}
                <div className='mt-3 flex gap-1.5'>
                  {!several && link && link !== pathname && (
                    <IslandButton
                      isMain
                      onClick={() => {
                        settle()
                        openLink(link)
                      }}
                    >
                      Open
                    </IslandButton>
                  )}
                  <IslandButton onClick={settle}>
                    {isJob ? 'Hide' : 'Dismiss'}
                  </IslandButton>
                </div>
              </div>
            )}
          </Pill>
        )}
      </AnimatePresence>
    </>
  )
}

interface PillProps {
  isOpen: boolean
  holdProps: ReturnType<typeof useHold>['holdProps']
  children: ReactNode
}

/** Black pill that grows and shrinks around whatever is in it. */
const Pill = ({ isOpen, holdProps, children }: PillProps) => {
  const contentRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 44, height: 44 })

  useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) return
    const measure = () =>
      setSize({ width: content.offsetWidth, height: content.offsetHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.div
      role='group'
      aria-label='What is done or under way'
      tabIndex={0}
      data-testid='island'
      data-open={isOpen}
      initial={{ opacity: 0, scale: 0.3, ...size }}
      animate={{ opacity: 1, scale: 1, ...size }}
      exit={{ opacity: 0, scale: 0.3, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      {...holdProps}
      className='pointer-events-auto relative overflow-hidden rounded-[22px] bg-island text-island-foreground shadow-[0_10px_30px_-6px_rgb(0_0_0/0.4)] ring-1 ring-island-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden'
    >
      <div
        ref={contentRef}
        className='absolute top-0 left-1/2 w-max -translate-x-1/2'
      >
        {children}
      </div>
    </motion.div>
  )
}

const Ring = ({ progress }: { progress: number }) => (
  <svg
    viewBox='0 0 24 24'
    className='h-5 w-5 -rotate-90 fill-none stroke-3'
    aria-hidden
  >
    <circle cx='12' cy='12' r='9' className='stroke-island-foreground/25' />
    <circle
      cx='12'
      cy='12'
      r='9'
      pathLength={100}
      strokeDasharray={100}
      strokeDashoffset={100 - Math.max(progress, 4)}
      strokeLinecap='round'
      className='stroke-island-foreground motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700'
    />
  </svg>
)

interface IslandButtonProps {
  isMain?: boolean
  onClick: () => void
  children: ReactNode
}

const IslandButton = ({ isMain, onClick, children }: IslandButtonProps) => (
  <button
    type='button'
    onClick={onClick}
    className={cn(
      'h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors',
      isMain
        ? 'bg-island-foreground text-island hover:bg-island-foreground/85'
        : 'bg-island-foreground/15 hover:bg-island-foreground/25'
    )}
  >
    {children}
  </button>
)
