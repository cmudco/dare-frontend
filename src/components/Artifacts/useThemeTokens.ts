import { useEffect, useState } from 'react'
import { THEME_TOKENS, type ThemeTokens } from './frameProtocol'

interface FrameTheme {
  tokens: ThemeTokens
  dark: boolean
}

/** What the frame lies on: the card of a reply, or the page itself. */
type Ground = 'card' | 'background'

const readTheme = (ground: Ground): FrameTheme => {
  const style = getComputedStyle(document.body)
  const values = THEME_TOKENS.map((name) => [
    name,
    style.getPropertyValue(`--${name}`).trim(),
  ])
  const tokens = Object.fromEntries(values) as ThemeTokens
  return {
    tokens: { ...tokens, background: tokens[ground] },
    dark: document.body.classList.contains('dark'),
  }
}

/** The colors DARE shows right now, in every theme and both modes. */
export const useThemeTokens = (ground: Ground): FrameTheme => {
  const [theme, setTheme] = useState(() => readTheme(ground))

  // The body carries the theme, and changes only after React has rendered.
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme(ground)))
    observer.observe(document.body, {
      attributeFilter: ['class', 'data-theme'],
    })
    return () => observer.disconnect()
  }, [ground])

  return theme
}
