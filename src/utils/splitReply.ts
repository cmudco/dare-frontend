import { parseMarkdownIntoBlocks } from 'streamdown'
import type { Artifact } from '@/redux/types/artifact'

export type ReplyPart =
  | { type: 'text'; text: string }
  | { type: 'visual'; visual: Artifact }

const FOOTNOTE = /\[\^[\w-]+\]:/

/**
 * The renderer keeps a reply with footnotes in one block, and takes `[^a-z]` in
 * code for one. Without a real footnote, `(^` stands in for it, equally long.
 */
const blocksOf = (text: string) => {
  if (FOOTNOTE.test(text) || !text.includes('[^'))
    return parseMarkdownIntoBlocks(text)
  let end = 0
  return parseMarkdownIntoBlocks(text.replace(/\[\^/g, '(^')).map((block) => {
    const start = end
    end += block.length
    return text.slice(start, end)
  })
}

/** The server counts characters; `length` counts most emoji as two. */
const countCharacters = (text: string) => [...text].length

const placeOf = ({ position }: Artifact) => position ?? Number.MAX_SAFE_INTEGER

/**
 * Puts each visual where it was made. It stands only between two blocks, where
 * the renderer cuts too, so a list, a table or a code block stays whole.
 */
export const splitReply = (text: string, visuals: Artifact[]): ReplyPart[] => {
  if (visuals.length === 0) return [{ type: 'text', text }]

  const waiting = [...visuals].sort(
    (one, other) => placeOf(one) - placeOf(other)
  )
  const parts: ReplyPart[] = []
  let between = ''
  let passed = 0
  const addText = () => {
    if (between.trim()) parts.push({ type: 'text', text: between })
    between = ''
  }

  for (const block of blocksOf(text)) {
    while (waiting.length > 0 && placeOf(waiting[0]) <= passed) {
      addText()
      parts.push({ type: 'visual', visual: waiting.shift()! })
    }
    between += block
    passed += countCharacters(block)
  }
  addText()
  return [
    ...parts,
    ...waiting.map((visual): ReplyPart => ({ type: 'visual', visual })),
  ]
}
