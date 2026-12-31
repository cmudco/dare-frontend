import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/redux/hooks'
import { selectNewsOnScreen } from '@/redux/hubSelectors'
import { needsCard, useToastStore } from '@/stores/ui/toastStore'
import { ToastIsland } from './ToastIsland'
import { ToastStack } from './ToastStack'

/** What just happened: good news in the island at the top, and cards under the bell
 * for what needs the user. Both make room for an open sidebar. */
const ToastContainer: React.FC = () => {
  const toasts = useToastStore((s) => s.toasts)
  const removeToast = useToastStore((s) => s.removeToast)
  const isSidebarOpen = useAppSelector((state) => state.feedback.isOpen)

  const newsOnScreen = useAppSelector(selectNewsOnScreen)

  // The sidebar shows the same news now.
  useEffect(() => {
    for (const { id, notificationId } of toasts)
      if (notificationId !== undefined && newsOnScreen.includes(notificationId))
        removeToast(id)
  }, [toasts, newsOnScreen, removeToast])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div className='pointer-events-none fixed inset-0 z-1000 print:hidden'>
      <div
        className={cn(
          'absolute inset-x-0 top-4 flex justify-center',
          // Stays in the middle of the window while its widest fits beside the
          // sidebar, and moves over only as far as it must.
          isSidebarOpen && 'md:right-[max(0px,calc(1484px-100vw))]'
        )}
      >
        <ToastIsland
          toasts={toasts.filter((toast) => !needsCard(toast))}
          onClose={removeToast}
        />
      </div>
      <div
        className={cn(
          'absolute top-22 right-4 flex max-w-[calc(100%-2rem)] justify-end',
          isSidebarOpen && 'md:right-[502px] md:max-w-[calc(100%-518px)]'
        )}
      >
        <ToastStack toasts={toasts.filter(needsCard)} onClose={removeToast} />
      </div>
    </div>,
    document.body
  )
}

export default ToastContainer
