import { framePolicy, inShell, LOCK_SCRIPT, withoutSrcdoc } from './frameLock'
import type { FrameKind, ThemeTokens } from './frameProtocol'

export interface FrameContent {
  kind: FrameKind
  /** A Word or PowerPoint file gets it too. */
  title: string
  source: string
  tokens: ThemeTokens
  dark: boolean
  /** The address of the parts, e.g. https://dare.example.org/frame/3f2a9c. */
  folder: string
}

interface FramePart {
  name: string
  isNeeded: (content: FrameContent) => boolean
}

const PARTS: FramePart[] = [
  { name: 'core', isNeeded: () => true },
  {
    name: 'charts',
    isNeeded: ({ source }) => /\b(chart|lines)\s*\(/.test(source),
  },
  { name: 'flow', isNeeded: ({ source }) => /\bflow\s*\(/.test(source) },
  { name: 'slides', isNeeded: ({ kind }) => kind === 'slides' },
  { name: 'document', isNeeded: ({ kind }) => kind === 'document' },
]

/** HTML looks for these marks before JavaScript reads the script. */
const inlineScript = (code: string) =>
  `<script>${code.replace(/<(?=\/script|!--)/gi, '\\x3C')}\n</script>`

const BODIES: Record<FrameKind, (source: string) => string> = {
  visual: inlineScript,
  page: withoutSrcdoc,
  slides: (source) =>
    inlineScript(`makeSlides(async (pptx, theme) => {\n${source}\n})`),
  document: (source) =>
    inlineScript(`makeDocument(async (docx) => {\n${source}\n})`),
}

const titleElement = (title: string) =>
  `<title>${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title>`

/** CSS reads \3c as <, so no value can close the style element. */
const themeStyle = (tokens: ThemeTokens) => {
  const variables = Object.entries(tokens).map(
    ([name, value]) => `--${name}:${value}`
  )
  const css = `:root{${variables.join(';')}}`
  return `<style>${css.replace(/</g, '\\3c ')}</style>`
}

const partScripts = (content: FrameContent) =>
  PARTS.filter((part) => part.isNeeded(content))
    .map(({ name }) => `${content.folder}/${name}.js`)
    .map((url) => `<script src="${url}"></script>`)
    .join('\n')

/** For the srcdoc of an iframe with sandbox="allow-scripts". */
export const frameDocument = (content: FrameContent): string => {
  const { kind, title, source, tokens, dark, folder } = content
  return inShell(`<!doctype html>
<html data-kind="${kind}" data-mode="${dark ? 'dark' : 'light'}">
<head>
<meta http-equiv="Content-Security-Policy" content="${framePolicy(folder)}">
${inlineScript(LOCK_SCRIPT)}
${titleElement(title)}
${themeStyle(tokens)}
${partScripts(content)}
</head>
<body>${BODIES[kind](source)}`)
}
