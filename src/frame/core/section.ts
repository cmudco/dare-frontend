import { element } from './element'

export interface SectionText {
  title?: string
  note?: string
}

/** What an element lookup returns, so a page can pass its result on. */
type Target = string | HTMLElement | null

const findTarget = (target: Target) => {
  const place =
    typeof target === 'string'
      ? document.querySelector<HTMLElement>(target)
      : target
  if (!place) throw new Error(`There is no element "${target}" to draw in.`)
  return place
}

/** Hidden, it has no box at all; a frame that opens has no width either. */
const isTooNarrow = (drawn: Element) =>
  window.innerWidth > 100 &&
  drawn.getClientRects().length > 0 &&
  drawn.clientWidth === 0

const pageIsLoaded = async () => {
  if (document.readyState === 'complete') return
  await new Promise((loaded) => window.addEventListener('load', loaded))
}

/** A page may open its places while it loads, or right after. */
const demandWidth = async (place: HTMLElement) => {
  await pageIsLoaded()
  // Out of sight, a frame gets no requestAnimationFrame.
  await new Promise((later) => setTimeout(later, 20))
  if ([...place.children].some(isTooNarrow)) {
    throw new Error('The element to draw in has no width.')
  }
}

const appendSection = ({ title, note }: SectionText) => {
  const section = element('section', { className: 'drawing' })
  if (title) section.append(element('h3', { textContent: title }))
  if (note) section.append(element('p', { textContent: note }))
  const place = element('div')
  section.append(place)
  document.body.append(section)
  return place
}

/** The result draws in its target, or without one in a new titled section. */
export const drawingFunction =
  <Options extends SectionText, Result>(
    draw: (place: HTMLElement, options: Options) => Result,
    textOf: (options: Options) => SectionText = (options) => options
  ) =>
  (...args: [options: Options] | [target: Target, options: Options]) => {
    try {
      const [place, options] =
        args.length === 2
          ? [findTarget(args[0]), args[1]]
          : [appendSection(textOf(args[0])), args[0]]
      const result = draw(place, options)
      window.dareFrame.waitFor(demandWidth(place))
      return result
    } catch (error) {
      // Each part bundles its own run.ts; only core's, on window, reports.
      window.dareFrame.fail(error)
      throw error
    }
  }
