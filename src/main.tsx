import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import { store } from './redux/store.ts'
import { ThemeProvider } from './providers/ThemeProvider.tsx'
import * as Sentry from '@sentry/react'
import { installDeliberationDevTools } from './dev/simulateDeliberation'
import { config } from './config/environment'

// Reports carry the page address, and on these pages the address is a credential.
const CREDENTIAL_PAGES = ['/password-reset/', '/users/confirm-email']

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: config.environment,
  enabled: !CREDENTIAL_PAGES.some((path) =>
    window.location.pathname.startsWith(path)
  ),
  integrations: [
    // Console arguments can hold chat, file and workflow content.
    Sentry.breadcrumbsIntegration({ console: false }),
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllInputs: true,
      blockAllMedia: true,
    }),
  ],

  tracesSampleRate: 1.0,

  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
})

if (import.meta.env.DEV) {
  installDeliberationDevTools(store)
}

createRoot(document.getElementById('root')!).render(
  <Sentry.ErrorBoundary fallback={<p>An error has occurred</p>}>
    <Provider store={store}>
      <ThemeProvider>
        <MotionConfig reducedMotion='user'>
          <App />
        </MotionConfig>
      </ThemeProvider>
    </Provider>
  </Sentry.ErrorBoundary>
)
