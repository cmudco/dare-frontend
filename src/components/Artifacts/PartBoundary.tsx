import { Suspense, type ReactNode } from 'react'
import * as Sentry from '@sentry/react'
import { Skeleton } from '@/components/ui/skeleton'
import ReloadNotice from './ReloadNotice'

/** Keeps a part that does not load, or fails, from taking the app with it. */
const PartBoundary = ({ children }: { children: ReactNode }) => (
  <Sentry.ErrorBoundary fallback={<ReloadNotice />}>
    <Suspense fallback={<Skeleton className='m-4 h-64' />}>{children}</Suspense>
  </Sentry.ErrorBoundary>
)

export default PartBoundary
