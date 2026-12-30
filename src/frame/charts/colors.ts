import { paintedColor } from '../core/color'
import { NAMED_COLORS } from '../core/namedColors'

/** The words that a source uses for colors, in the current theme. */
export const themeColors = () => {
  const { token } = window.dareFrame
  // ECharts calculates with colors but cannot read oklch() or modern hsl(),
  // and its scales lose transparency, so every color lies on the background.
  const read = (color: string) =>
    `rgb(${paintedColor(token('background'), color)})`
  const gray = token('muted-foreground')
  return {
    strong: read(token('chart-1')),
    muted: read(gray),
    // The gray of bars(), which leaves the weight to the strong ones.
    mutedBar: read(`color-mix(in srgb, ${gray} 45%, transparent)`),
    faint: read(token('border')),
    text: read(token('foreground')),
    background: read(token('background')),
    c1: read(token('chart-1')),
    c2: read(token('chart-2')),
    c3: read(token('chart-3')),
    c4: read(token('chart-4')),
    c5: read(token('chart-5')),
    red: read(NAMED_COLORS.red),
    blue: read(NAMED_COLORS.blue),
    green: read(NAMED_COLORS.green),
    yellow: read(NAMED_COLORS.yellow),
  }
}

export type Colors = ReturnType<typeof themeColors>
