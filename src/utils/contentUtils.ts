/**
 * Returns true when the string begins with an HTML tag — used to distinguish
 * legacy HTML-stored prompts from newer raw-markdown ones.
 */
export const isHtmlContent = (s: string): boolean =>
  /<[a-zA-Z][^>]*>/.test(s.trim().slice(0, 200))

/**
 * Returns true when the string contains no markdown syntax.
 * Plain text / ASCII-art diagrams must be rendered verbatim inside a <pre>
 * block; feeding them to a markdown renderer collapses spaces and treats
 * `|` as table delimiters, which destroys the visual structure.
 */
export const isPlainTextContent = (s: string): boolean =>
  !/^#{1,6}\s|\*{1,2}[^*\n]+\*{1,2}|`|\[.+\]\(.+\)|^>/m.test(s)

const TEXT_BLOCKS = 'p, div, li, pre, blockquote, h1, h2, h3, h4, h5, h6'

/** The text of an HTML-stored prompt, one line per paragraph or list item. */
export const htmlToPlainText = (html: string): string => {
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  body
    .querySelectorAll('br')
    .forEach((lineBreak) => lineBreak.replaceWith('\n'))
  body.querySelectorAll('li').forEach((item) => item.prepend('- '))
  body.querySelectorAll(TEXT_BLOCKS).forEach((block) => block.append('\n'))
  return (body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}
