import { format } from 'echarts/core'

export const FONT_FAMILY = "'Open Sans', system-ui, sans-serif"

/** In pixels, on one line. */
export const textWidth = (text: string, size: number, weight = 400) =>
  format.getTextRect(text, `${weight} ${size}px ${FONT_FAMILY}`).width

/** ECharts would keep the space at the end of each line. */
export const wrapWords = (
  text: string,
  size: number,
  width: number,
  weight = 400
) =>
  text.split(' ').reduce((wrapped, word) => {
    const line = wrapped.slice(wrapped.lastIndexOf('\n') + 1)
    const isFitting = textWidth(`${line} ${word}`, size, weight) <= width
    return `${wrapped}${isFitting ? ' ' : '\n'}${word}`
  })
