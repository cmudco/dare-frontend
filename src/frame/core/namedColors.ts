/**
 * Colors that belong to a thing, such as those of a party, in every theme.
 * Each stands out from a light and from a dark background.
 */
export const NAMED_COLORS = {
  red: 'oklch(0.6 0.21 25)',
  blue: 'oklch(0.58 0.17 255)',
  green: 'oklch(0.6 0.14 150)',
  yellow: 'oklch(0.67 0.14 80)',
}

export type NamedColor = keyof typeof NAMED_COLORS

/** What a row or a line may be: the main one, or in a color of its own. */
export type Tone = 'strong' | NamedColor

const isNamed = (tone: string): tone is NamedColor => tone in NAMED_COLORS

/** A model may also write a tone that does not exist. */
export const namedColor = (tone: string = '') =>
  isNamed(tone) ? tone : undefined
