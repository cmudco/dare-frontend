import React from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/redux/hooks'
import { useToastStore } from '@/stores/ui/toastStore'
import { ToastCard } from './ToastCard'

/** What just happened, under the header's bell and beside an open sidebar. */
const ToastContainer: React.FC = () => {
  const toasts = useToastStore((s) => s.toasts)
  const removeToast = useToastStore((s) => s.removeToast)
  const isSidebarOpen = useAppSelector((state) => state.feedback.isOpen)

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className={cn(
        'pointer-events-none fixed inset-0 z-1000 flex items-start justify-end px-4 pt-22 pb-4 print:hidden',
        isSidebarOpen && 'md:pr-[416px]'
      )}
    >
      <div className='relative flex max-w-full flex-col gap-2'>
        <AnimatePresence mode='popLayout'>
          {toasts.map((t) => (
            // It leaves by folding into its icon, and the others glide into its place.
            <motion.div
              key={t.id}
              layout='position'
              style={{ originX: '22px', originY: '22px' }}
              exit={{ opacity: 0, scale: 0.3 }}
              transition={{
                duration: 0.18,
                ease: 'easeIn',
                layout: { type: 'spring', stiffness: 420, damping: 32 },
              }}
            >
              <ToastCard toast={t} onClose={removeToast} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>,
    document.body
  )
}

export default ToastContainer
