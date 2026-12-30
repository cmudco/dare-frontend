import { element } from './element'
import { NAMED_COLORS, namedColor, type Tone } from './namedColors'
import { drawingFunction, type SectionText } from './section'

type HistoryEvent = [
  when: string | number,
  what: string,
  note?: string,
  tone?: Tone,
]

interface TimelineOptions extends SectionText {
  events: HistoryEvent[]
}

const eventElement = ([when, what, note, tone]: HistoryEvent) => {
  const dot = element('i')
  const color = namedColor(tone)
  if (color) dot.style.color = NAMED_COLORS[color]
  const text = element('div', {}, element('b', { textContent: what }))
  if (note) text.append(element('span', { textContent: note }))
  return element(
    'li',
    { className: tone === 'strong' ? 'strong' : '' },
    element('time', { textContent: `${when}` }),
    dot,
    text
  )
}

export const timeline = drawingFunction(
  (place, { events }: TimelineOptions) => {
    const list = element('ol', {}, ...events.map(eventElement))
    place.replaceChildren(element('div', { className: 'timeline fluid' }, list))
  }
)
