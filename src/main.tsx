import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import { store } from './redux/store.ts'
import { ThemeProvider } from './providers/ThemeProvider.tsx'
import * as Sentry from '@sentry/react'
import { installDeliberationDevTools } from './dev/simulateDeliberation'
import { config } from './config/environment'

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: config.environment,
  integrations: [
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

// A deploy renames the lazy-loaded chunks, so a tab opened before it can fail
// its next import. Reload onto the current build, at most once a minute.
const STALE_BUILD_RELOAD_KEY = 'dare:stale-build-reload'
window.addEventListener('vite:preloadError', () => {
  const lastReload = Number(sessionStorage.getItem(STALE_BUILD_RELOAD_KEY))
  if (Date.now() - lastReload < 60_000) return
  sessionStorage.setItem(STALE_BUILD_RELOAD_KEY, String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <Sentry.ErrorBoundary fallback={<p>An error has occurred</p>}>
    <Provider store={store}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </Provider>
  </Sentry.ErrorBoundary>
)
