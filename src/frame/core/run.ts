import { tell } from './messages'

const unfinished = new Set<Promise<unknown>>()
let isReported = false

const report = (error: string | null) => {
  if (isReported) return
  isReported = true
  tell({ type: 'dare:report', error })
}

interface Thrown {
  message?: unknown
  name?: unknown
}

/** Anything can be thrown, also nothing. */
const describe = (error: unknown) => {
  const { message, name }: Thrown = Object(error)
  const text = message || name || (typeof error === 'string' && error)
  return String(text || 'Unknown error')
}

export const fail = (error: unknown) => report(describe(error))

/** The report waits for this work and carries its error. */
export const waitFor = (work: Promise<unknown>) => {
  const settled: Promise<unknown> = work
    .catch(fail)
    .finally(() => unfinished.delete(settled))
  unfinished.add(settled)
}

/** Work that ends may have started more. */
export const finishWork = async () => {
  while (unfinished.size) await Promise.all(unfinished)
}

const isContent = (node: Node) =>
  node instanceof Element
    ? !node.matches('script, style')
    : node instanceof Text && node.data.trim() !== ''

const reportResult = async () => {
  await finishWork()
  const isDrawn = [...document.body.childNodes].some(isContent)
  report(isDrawn ? null : 'Nothing was drawn.')
}

export const watchRun = () => {
  window.addEventListener('error', ({ error, message }) => {
    const isNotice = message.startsWith('ResizeObserver loop')
    if (!isNotice) fail(error ?? message)
  })
  window.addEventListener('unhandledrejection', ({ reason }) => fail(reason))
  window.addEventListener('load', reportResult)
}
