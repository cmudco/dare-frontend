import type {
  FrameMessage,
  ThemeToken,
} from '@/components/Artifacts/frameProtocol'

/** What core.js offers the other parts, which are bundles of their own. */
export interface DareFrame {
  /** Its current value. */
  token(name: ThemeToken): string
  /** Called again whenever the theme changes. */
  onTheme(redraw: () => void): void
  /** The report waits for this. Async work outside it loses its error. */
  waitFor(work: Promise<unknown>): void
  /** This did not work. The first failure is what the page hears. */
  fail(error: unknown): void
  tell(message: FrameMessage, transfer?: Transferable[]): void
  /** The drawing of a file's preview. The report does not wait for it. */
  preview?: Promise<void>
}

declare global {
  interface Window {
    dareFrame: DareFrame
  }
}
