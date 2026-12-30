import { element } from './element'
import { NAMED_COLORS, namedColor, type Tone } from './namedColors'
import { drawingFunction, type SectionText } from './section'

interface Card {
  title: string
  /** The group it belongs to; each group has a color. */
  tag?: string
  /** Its key figure, such as a price or a year. */
  value?: string | number
  note?: string
  tone?: Tone
}

interface CardsOptions extends SectionText {
  items: Card[]
}

const GROUP_COLORS = [1, 2, 3, 4, 5].map((index) => `var(--chart-${index})`)

const cardElement = (card: Card, groups: string[]) => {
  const { title, tag, value, note, tone } = card
  const box = element('li', { className: tone === 'strong' ? 'strong' : '' })
  if (tag) {
    const color = namedColor(tone)
    const place = groups.indexOf(tag) % GROUP_COLORS.length
    const mark = element('i')
    mark.style.background = color ? NAMED_COLORS[color] : GROUP_COLORS[place]
    box.append(element('small', {}, mark, new Text(tag)))
  }
  if (value !== undefined) {
    box.append(element('strong', { textContent: `${value}` }))
  }
  box.append(element('b', { textContent: title }))
  if (note) box.append(element('span', { textContent: note }))
  return box
}

export const cards = drawingFunction((place, { items }: CardsOptions) => {
  const groups = [...new Set(items.flatMap(({ tag }) => tag ?? []))]
  const list = items.map((card) => cardElement(card, groups))
  place.replaceChildren(
    element('div', { className: 'cards fluid' }, element('ul', {}, ...list))
  )
})
