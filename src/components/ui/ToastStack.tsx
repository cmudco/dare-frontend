import { AnimatePresence, motion } from 'framer-motion'
import { useHold } from '@/hooks/useHold'
import { cn } from '@/lib/utils'
import type { ToastItem } from '@/stores/ui/toastStore'
import { ToastCard } from './ToastCard'

const EDGES_SHOWN = 2

interface ToastStackProps {
  toasts: ToastItem[]
  onClose: (id: string) => void
}

/** Cards on top of each other, the newest in front; pointing at them fans them out. */
export const ToastStack = ({ toasts, onClose }: ToastStackProps) => {
  const { isHeld, release, holdProps } = useHold()
  const hidden = toasts.length - 1

  return (
    <div
      className='pointer-events-auto relative w-96 max-w-full'
      {...holdProps}
    >
      <AnimatePresence mode='popLayout'>
        {[...toasts].reverse().map((toast, depth) => {
          const isBehind = depth > 0 && !isHeld
          const edge = isBehind ? Math.min(depth, EDGES_SHOWN) : 0
          return (
            <motion.div
              key={toast.id}
              layout='position'
              animate={{
                opacity: isBehind && depth > EDGES_SHOWN ? 0 : 1,
                y: edge * 9,
                scale: 1 - edge * 0.045,
              }}
              // It leaves by folding into its icon.
              exit={{
                opacity: 0,
                scale: 0.3,
                transition: { duration: 0.18, ease: 'easeIn' },
              }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              style={{ zIndex: toasts.length - depth, originY: 1 }}
              className={cn(
                isBehind ? 'absolute inset-0' : 'relative',
                depth > 0 && isHeld && 'mt-2'
              )}
            >
              <ToastCard
                toast={toast}
                isBehind={isBehind}
                isHeld={isHeld}
                onClose={onClose}
                onDone={release}
              />
            </motion.div>
          )
        })}
      </AnimatePresence>
      {hidden > 0 && !isHeld && (
        <span
          style={{ zIndex: toasts.length + 1 }}
          className='absolute -bottom-7 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-2.5 py-0.5 text-[11px] font-semibold text-background'
        >
          {hidden} more
        </span>
      )}
    </div>
  )
}
