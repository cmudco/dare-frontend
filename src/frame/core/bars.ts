import { element } from './element'
import { NAMED_COLORS, namedColor, type Tone } from './namedColors'
import { numberFormatter } from './numbers'
import { drawingFunction, type SectionText } from './section'

type BarRow = [label: string, value: number, tone?: Tone]

interface BarsOptions extends SectionText {
  /** What sits on the number, such as '%'. */
  unit?: string
  format?: (value: number) => string
  rows: BarRow[]
}

/** Where a bar lies in its track, in percent of the track. */
interface BarGeometry {
  start: number
  width: number
}

/** The least that still shows a small value. */
const SLIVER = 0.6

export const barGeometry = (values: number[]): BarGeometry[] => {
  const lowest = Math.min(0, ...values)
  const span = Math.max(0, ...values) - lowest || 1
  const zero = (Math.abs(lowest) / span) * 100
  return values.map((value) => {
    const share = (Math.abs(value) / span) * 100
    const width = value === 0 ? 0 : Math.max(SLIVER, share)
    const start = value < 0 ? zero - width : zero
    return { start: Math.min(Math.max(0, start), 100 - width), width }
  })
}

const barElement = (
  [label, , tone]: BarRow,
  { start, width }: BarGeometry,
  value: string
) => {
  const fill = element('i')
  fill.style.marginLeft = `${start}%`
  fill.style.width = `${width}%`
  const color = namedColor(tone)
  if (color) {
    fill.style.background = NAMED_COLORS[color]
    fill.style.opacity = '1'
  }
  return element(
    'div',
    { className: tone === 'strong' ? 'bar strong' : 'bar' },
    element('span', { className: 'label', textContent: label }),
    element('span', { className: 'track' }, fill),
    element('b', { textContent: value })
  )
}

export const bars = drawingFunction((place, options: BarsOptions) => {
  const { rows, unit } = options
  const values = rows.map(([, value]) => value)
  const format = options.format ?? numberFormatter(values, unit)
  const geometry = barGeometry(values)
  const drawn = rows.map((row, index) =>
    barElement(row, geometry[index], format(values[index]))
  )
  place.replaceChildren(
    element('div', { className: 'bars fluid' }, element('div', {}, ...drawn))
  )
})
