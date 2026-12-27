import { Suspense, useState, type ReactNode } from 'react'
import * as Sentry from '@sentry/react'
import { Skeleton } from '@/components/ui/skeleton'
import { forgetFailures } from './lazyPart'
import Notice from './Notice'

const reloadPage = () => window.location.reload()

/** Keeps a part that does not load, or fails, from taking the app with it. */
const PartBoundary = ({ children }: { children: ReactNode }) => {
  // After a deployment the old files are gone; only a reload gets the new ones.
  const [hasRetried, setHasRetried] = useState(false)

  const prepareRetry = () => {
    forgetFailures()
    setHasRetried(true)
  }

  return (
    <Sentry.ErrorBoundary
      onReset={prepareRetry}
      fallback={({ resetError }) => (
        <Notice
          text='This could not be shown.'
          onRetry={hasRetried ? reloadPage : resetError}
          retryLabel={hasRetried ? 'Reload the page' : undefined}
          className='h-full justify-center p-8'
        />
      )}
    >
      <Suspense fallback={<Skeleton className='m-4 h-64' />}>
        {children}
      </Suspense>
    </Sentry.ErrorBoundary>
  )
}

export default PartBoundary
