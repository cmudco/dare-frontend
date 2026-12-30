import { z } from 'zod'

/** Higher than any drawing; one with 100vh in it would grow without end. */
const MOST_HEIGHT = 5000
/** A model reads the error, and any source can write one. */
const MOST_LETTERS = 500

const frameMessage = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('dare:size'),
    height: z
      .number()
      .positive()
      .transform((height) => Math.min(height, MOST_HEIGHT)),
  }),
  z.object({
    type: z.literal('dare:report'),
    /** Null when all is drawn. */
    error: z
      .string()
      .transform((error) => error.slice(0, MOST_LETTERS))
      .nullable(),
  }),
  z.object({
    type: z.literal('dare:file'),
    bytes: z.instanceof(ArrayBuffer),
  }),
  z.object({
    type: z.literal('dare:picture'),
    /** A PNG, or null if none can be made. */
    bytes: z.instanceof(ArrayBuffer).nullable(),
  }),
])

/** What the locked frame tells the page around it. */
export type FrameMessage = z.infer<typeof frameMessage>

/** A source can post messages of its own, so none is taken as it comes. */
export const readFrameMessage = (data: unknown): FrameMessage | null =>
  frameMessage.safeParse(data).data ?? null

/** Messages come from this window and go to it, not from the shell around it. */
export const lockedWindow = (iframe: HTMLIFrameElement): Window | undefined => {
  const shell = iframe.contentWindow
  // To ask another origin for a frame that is not there yet throws an error.
  return shell?.length ? shell.frames[0] : undefined
}

/** What the page asks of the frame. */
export type FrameRequest =
  | { type: 'dare:theme'; tokens: ThemeTokens; dark: boolean }
  | { type: 'dare:take-picture' }

/** The theme values that the frame needs, without their dashes. */
export const THEME_TOKENS = [
  'background',
  'foreground',
  'card',
  'muted',
  'muted-foreground',
  'border',
  'primary',
  'primary-foreground',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'brand-from',
  'brand-to',
] as const

export type ThemeToken = (typeof THEME_TOKENS)[number]
export type ThemeTokens = Record<ThemeToken, string>
export type FrameKind = 'visual' | 'page' | 'slides' | 'document'
