const FONT = "13px 'Open Sans'"

/** Layouts measure texts, so they need the real font. */
export const onceFontIsLoaded = (draw: () => void) => {
  if (document.fonts.check(FONT)) return draw()
  window.dareFrame.waitFor(document.fonts.load(FONT).then(draw))
}
