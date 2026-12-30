/** Where a tab ends, as docx-preview reads it from the file. */
interface Stop {
  /** In points, such as '468.00pt'. */
  position: string
  style: string
  leader: string | null
}

/** A piece of the file, as docx-preview reads it. */
interface Piece {
  type: string
  text?: string
  className?: string
  tabs?: Stop[]
  children?: Piece[]
}

const PIXELS_PER_POINT = 96 / 72
/** Word's own stops, half an inch apart. */
const STOP_WIDTH = 48

const isTab = ({ type, text }: Piece) => type === 'tab' || text === '\t'

/** Gives tabs a class, as docx-preview draws spaces, and returns their paragraphs. */
export const markTabs = (piece: Piece, paragraph = piece): Piece[] => {
  if (!piece.children) return []
  const children = piece.children.flatMap((child) =>
    child.type === 'text' && child.text
      ? child.text.split(/(\t)/).map((text) => ({ ...child, text }))
      : child
  )
  piece.children = children.map((child) =>
    isTab(child) ? { type: 'run', className: 'tab', children: [] } : child
  )
  return children.flatMap((child) =>
    isTab(child)
      ? paragraph
      : markTabs(child, child.type === 'paragraph' ? child : paragraph)
  )
}

const LEADERS = new Map([
  ['underscore', 'solid'],
  ['dot', 'dotted'],
])
/** How much of the text after a tab stands before its stop. */
const BEFORE_STOP = new Map([
  ['center', 0.5],
  ['right', 1],
])

const widthBetween = (tab: Element, paragraph: Element, next?: Element) => {
  const text = document.createRange()
  text.selectNodeContents(paragraph)
  text.setStartAfter(tab)
  if (next && paragraph.contains(next)) text.setEndBefore(next)
  return text.getBoundingClientRect().width
}

const isUnderlined = ({ parentElement }: Element) =>
  parentElement &&
  getComputedStyle(parentElement).textDecorationLine.includes('underline')

/**
 * Makes every tab as wide as in Word, with the line that Word draws there. The
 * paragraphs have the stops of their styles only once they are rendered.
 */
export const drawTabs = (pages: HTMLElement, paragraphs: Piece[]) => {
  const tabs = [...pages.querySelectorAll<HTMLElement>('.tab')]
  tabs.forEach((tab, index) => {
    const paragraph = tab.closest('p') as HTMLElement
    const { left } = paragraph.getBoundingClientRect()
    const indent = parseFloat(getComputedStyle(paragraph).marginLeft)
    const start = tab.getBoundingClientRect().left - left + indent
    const endOf = ({ position }: Stop) =>
      parseFloat(position) * PIXELS_PER_POINT
    // The tab before ends a little before its stop.
    const least = start + 2
    const stop = paragraphs[index].tabs?.find((each) => endOf(each) > least)
    const end = stop
      ? endOf(stop)
      : (Math.floor(least / STOP_WIDTH) + 1) * STOP_WIDTH
    const share = BEFORE_STOP.get(`${stop?.style}`) ?? 0
    const text = share * widthBetween(tab, paragraph, tabs[index + 1])
    // One pixel less, or rounding could push the tab to the next line.
    tab.style.width = `${end - start - text - 1}px`
    tab.style.borderBottomStyle =
      LEADERS.get(`${stop?.leader}`) ?? (isUnderlined(tab) ? 'solid' : 'none')
  })
}
