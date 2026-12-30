/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * The environment the app is running in
   * @values 'local' | 'dare-staging' | 'dare-production' | 'gt-production'
   */
  readonly VITE_APP_ENVIRONMENT:
    | 'local'
    | 'dare-staging'
    | 'dare-production'
    | 'gt-production'

  /**
   * Django backend API URL
   * @example 'http://localhost:8000'
   * @example 'https://daretools.com'
   */
  readonly VITE_DJANGO_BACKEND_URL: string

  /**
   * WebSocket connection URL
   * @example 'ws://localhost:8000'
   * @example 'wss://daretools.com'
   */
  readonly VITE_WEBSOCKET_URL: string

  /**
   * Socratic Bots application URL (optional)
   * @example 'http://localhost:5174'
   */
  readonly VITE_SOCRATIC_BOOKS_URL?: string

  /**
   * Sentry DSN for error tracking (optional)
   */
  readonly VITE_SENTRY_DSN?: string

  /** The folder of the frame's parts under `/frame/`, set by the build. */
  readonly FRAME_VERSION: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
