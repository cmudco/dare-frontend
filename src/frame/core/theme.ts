import type {
  ThemeToken,
  ThemeTokens,
} from '@/components/Artifacts/frameProtocol'
import { onRequest } from './messages'

const root = document.documentElement
const redraws: (() => void)[] = []

export const token = (name: ThemeToken) =>
  getComputedStyle(root).getPropertyValue(`--${name}`)

export const onTheme = (redraw: () => void) => {
  redraws.push(redraw)
}

export const redrawAll = () => redraws.forEach((redraw) => redraw())

const applyTheme = (tokens: ThemeTokens, dark: boolean) => {
  for (const [name, value] of Object.entries(tokens)) {
    root.style.setProperty(`--${name}`, value)
  }
  root.dataset.mode = dark ? 'dark' : 'light'
  redrawAll()
}

export const followTheme = () =>
  onRequest((request) => {
    if (request.type === 'dare:theme') applyTheme(request.tokens, request.dark)
  })
