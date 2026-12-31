import type { ChartOption, ItemOf } from './echarts'
import { GAP } from './room'

type Layout = NonNullable<ItemOf<ChartOption['series']>['labelLayout']>
type LayoutOf = Extract<Layout, (...given: never[]) => unknown>
type Label = Parameters<LayoutOf>[0]
type Box = Label['rect']

const isOver = (one: Box, other: Box) =>
  one.x < other.x + other.width &&
  other.x < one.x + one.width &&
  one.y < other.y + other.height &&
  other.y < one.y + one.height

/** Where the source puts a name, then beside, below and above its dot. */
const placesFor = (dot: Box, name: Box, width: number): Box[] => {
  const last = width - name.width
  const inPicture = (x: number) => Math.max(0, Math.min(x, last))
  const x = inPicture(dot.x + (dot.width - name.width) / 2)
  const y = dot.y + (dot.height - name.height) / 2
  const beside = [
    dot.x + dot.width + GAP / 2,
    dot.x - name.width - GAP / 2,
  ].filter((side) => side === inPicture(side))
  return [
    { ...name, x: inPicture(name.x) },
    ...beside.map((side) => ({ ...name, x: side, y })),
    { ...name, x, y: dot.y + dot.height + GAP / 2 },
    { ...name, x, y: dot.y - name.height - GAP / 2 },
  ].filter((box) => !isOver(box, dot))
}

/** Puts names where they cover no other name and no dot that has one. */
export const dotNames = (width: number) => {
  // ECharts asks for one after another, so all are known after the first look.
  const seen = new Map<string, { dot: Box; name: Box }>()
  return () => {
    const names = new Map<string, Box>()
    return ({ seriesIndex, dataIndex, rect, labelRect }: Label) => {
      const key = `${seriesIndex} ${dataIndex}`
      // A dot that grows into the picture has no size yet.
      if (rect.width) seen.set(key, { dot: rect, name: labelRect })
      const { dot, name } = seen.get(key) ?? { dot: rect, name: labelRect }
      // On its own dot, it has the color for that.
      if (isOver(name, dot)) return { hideOverlap: true }
      const taken = [...seen, ...names]
        .filter(([other]) => other !== key)
        .map(([, box]) => ('dot' in box ? box.dot : box))
      const place = placesFor(dot, name, width).find(
        (box) => !taken.some((other) => isOver(box, other))
      )
      // In a crowd, the name is only in the tooltip.
      if (!place) return { fontSize: 0 }
      names.set(key, place)
      return {
        x: place.x + place.width / 2,
        y: place.y,
        align: 'center',
        verticalAlign: 'top',
      } as const
    }
  }
}
