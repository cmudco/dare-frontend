import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import { tags } from '@lezer/highlight'

/** A color of the theme, near enough to its text color for thin letters. */
const ink = (token: string) =>
  `color-mix(in oklab, var(--${token}) 60%, var(--foreground))`

const COLORS = HighlightStyle.define([
  { tag: [tags.keyword, tags.tagName], color: ink('chart-1') },
  { tag: [tags.string, tags.regexp], color: ink('chart-2') },
  { tag: [tags.number, tags.bool, tags.atom], color: ink('chart-4') },
  {
    tag: [
      tags.function(tags.variableName),
      tags.definition(tags.variableName),
      tags.standard(tags.variableName),
      tags.attributeName,
    ],
    color: ink('chart-5'),
  },
  {
    tag: [tags.comment, tags.meta],
    color: 'var(--muted-foreground)',
    fontStyle: 'italic',
  },
])

const LAYOUT = EditorView.theme({
  '&': { height: '100%', fontSize: '0.875rem' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.6' },
  '.cm-content': { padding: '1rem 0', caretColor: 'var(--foreground)' },
  '.cm-line': { padding: '0 1rem 0 0.5rem' },
  '.cm-gutters': {
    padding: '0 0.5rem',
    border: 'none',
    backgroundColor: 'var(--background)',
    color: 'var(--muted-foreground)',
  },
  '.cm-activeLine': { backgroundColor: 'transparent' },
  '&.cm-focused .cm-activeLine': { backgroundColor: 'var(--muted)' },
  '&.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--accent)' },
})

/** In the colors of the theme, so it follows light, dark and every other. */
export const EDITOR_LOOK = [LAYOUT, syntaxHighlighting(COLORS)]
