import type { Size } from './geometry'
import type { ChartOption, ItemOf } from './echarts'
import { GAP, LAYER, type Room } from './room'
import { textWidth, wrapWords } from './text'

type Axis = ItemOf<ChartOption['xAxis'] | ChartOption['yAxis']>
type NamedAxis = Extract<Axis, { type?: 'category' }>
type NameLabel = NonNullable<NamedAxis['axisLabel']>
type NameFormat = Exclude<NameLabel['formatter'], string | undefined>

/** The least widths of a column whose name wraps, wraps tilted, or tilts. */
const [TO_WRAP, TO_WRAP_TILTED, TO_TILT] = [56, 40, 18]
const [NAME_SIZE, SMALL_SIZE] = [13, 11]
const SHOW_ALL = { interval: 0, hideOverlap: false }

export const hasNames = (axis: Axis): axis is NamedAxis =>
  axis.type === 'category' || 'data' in axis

const nameFormat = ({ axisLabel }: NamedAxis): NameFormat => {
  const { formatter = '{value}' } = axisLabel ?? {}
  return typeof formatter === 'string'
    ? (name) => formatter.replace('{value}', name)
    : (...given) => `${formatter(...given) ?? ''}`
}

const tiltedNames = (names: string[], column: number, width: number) => {
  // In a narrow grid, a tilt would take the width of the columns.
  const rotate = width > 270 ? 40 : 90
  const tilted = { ...SHOW_ALL, fontSize: SMALL_SIZE, rotate }
  // ECharts keeps the whole width free, also beside shorter names.
  const longest = Math.max(...names.map((name) => textWidth(name, SMALL_SIZE)))
  return column > TO_WRAP_TILTED
    ? { ...tilted, width: Math.min(88, longest + 1), overflow: 'break' }
    : { ...tilted, width: Math.min(140, longest + 1), overflow: 'truncate' }
}

/** All names stand below their columns: on one line, wrapped or tilted. */
const namesBelow = (names: string[], width: number, ownSize: number) => {
  // Not known before the first look, for which ECharts asks for all of them.
  if (!names.length) return SHOW_ALL
  const column = (width * 0.9) / names.length - GAP / 2
  const canWrap = column > TO_WRAP
  // Of numbered names, such as weeks, some may be left out.
  const areNumbered = names.every((name) => /\d/.test(name))

  const unbroken = canWrap ? names.flatMap((name) => name.split(' ')) : names
  const room = canWrap ? column : column - GAP
  const sizes = areNumbered && !canWrap ? [ownSize] : [ownSize, SMALL_SIZE]
  const fontSize = sizes.find((size) =>
    unbroken.every((text) => textWidth(text, size) <= room)
  )
  if (fontSize) return { ...SHOW_ALL, fontSize, width: column }
  if (areNumbered || column < TO_TILT) return {}
  return tiltedNames(names, column, width)
}

/** Given an axis, the axis for each look at the drawing. */
export const horizontalAxis = <Some extends Axis>(axis: Some) => {
  // ECharts asks for all names in the first look; a dataset may hold them.
  const names: string[] = []
  return (width: number, room: Room): Some => {
    const place = { zlevel: LAYER.below, nameLocation: 'middle', nameGap: GAP }
    if (!hasNames(axis)) {
      const splitNumber = Math.min(5, Math.max(3, Math.round(width / 100)))
      return { ...axis, ...place, splitNumber }
    }
    const format = nameFormat(axis)
    const formatter: NameFormat = (...given) => {
      names[given[1]] = format(...given)
      return names[given[1]]
    }
    const own = { fontSize: NAME_SIZE, ...axis.axisLabel }
    const look = namesBelow(names, width, Number(own.fontSize))
    const margin = GAP + room.belowNames
    const axisLabel = { ...own, rotate: 0, margin, formatter, ...look }
    return { ...axis, ...place, axisLabel }
  }
}

/** A second scale stands on the right and shares the lines of the first. */
const SECOND_SCALE = {
  alignTicks: true,
  splitLine: { show: false },
  nameTextStyle: { align: 'right' },
}

export const verticalAxis = <Some extends Axis>(
  axis: Some,
  { isSecond, isAlone }: { isSecond: boolean; isAlone: boolean },
  { width }: Size,
  room: Room
): Some => {
  const place = {
    zlevel: LAYER.beside,
    nameLocation: axis.inverse ? 'start' : 'end',
    nameGap: 12,
    nameTextStyle: { align: 'left' },
    ...(isSecond && SECOND_SCALE),
  }
  const margin = GAP + room.besideNames
  const axisLabel = { ...axis.axisLabel, margin }
  if (!hasNames(axis)) {
    // Only from a scale on the left is it known how far it has to move.
    const canMove = isAlone && axis.position !== 'right'
    return { ...axis, ...place, ...(canMove && { axisLabel }) }
  }
  const format = nameFormat(axis)
  const formatter: NameFormat = (...given) =>
    wrapWords(format(...given), NAME_SIZE, Math.min(150, width * 0.28))
  return { ...axis, ...place, axisLabel: { ...axisLabel, formatter } }
}
