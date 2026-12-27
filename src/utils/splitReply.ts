import { parseMarkdownIntoBlocks } from 'streamdown'
import type { Artifact } from '@/redux/types/artifact'

export type ReplyPart =
  | { type: 'text'; text: string }
  | { type: 'visual'; visual: Artifact }

/** The server counts characters; `length` counts most emoji as two. */
const countCharacters = (text: string) => [...text].length

/**
 * Puts each visual where it was made. It stands only between two blocks, where
 * the renderer cuts too, so a list, a table or a code block stays whole.
 */
export const splitReply = (text: string, visuals: Artifact[]): ReplyPart[] => {
  if (visuals.length === 0) return [{ type: 'text', text }]

  const blocks = parseMarkdownIntoBlocks(text)
  const starts = blocks.map((_, index) =>
    countCharacters(blocks.slice(0, index).join(''))
  )
  const blocksBefore = ({ position }: Artifact) =>
    starts.filter((start) => start < (position ?? Infinity)).length

  let taken = 0
  const textUpTo = (end: number): ReplyPart[] => {
    const between = blocks.slice(taken, end).join('')
    taken = end
    return between.trim() ? [{ type: 'text', text: between }] : []
  }
  return [
    ...visuals
      .map((visual) => ({ visual, end: blocksBefore(visual) }))
      .sort((one, other) => one.end - other.end)
      .flatMap(({ visual, end }): ReplyPart[] => [
        ...textUpTo(end),
        { type: 'visual', visual },
      ]),
    ...textUpTo(blocks.length),
  ]
}
