import assert from 'node:assert/strict'
import test from 'node:test'
import { importSource } from './import-source.mjs'

const { splitReply } = await importSource(
  "export { splitReply } from './utils/splitReply'"
)

const visual = (id, position) => ({ id, position })
/** Where the visuals stand: texts as they are, visuals by their id. */
const shown = (text, ...visuals) =>
  splitReply(text, visuals).map((part) => part.text ?? part.visual.id)
const after = (text, words) => text.indexOf(words) + words.length

test('a visual stands between the paragraphs it was made between', () => {
  const text = 'Before.\n\nAfter.'
  assert.deepEqual(shown(text, visual(1, 7)), ['Before.\n\n', 1, 'After.'])
  assert.deepEqual(shown(text, visual(1, 0)), [1, text])
  assert.deepEqual(shown(text, visual(1, text.length)), [text, 1])
})

for (const [block, words] of [
  ['A paragraph of several words.', 'several wo'],
  ['- One\n- Two\n\n- Three', 'Two'],
  ['| Park | Visits |\n| --- | --- |\n| Zion | 4.9 |', 'Zion'],
  ['```js\nlet a = 1\n\nlet b = 2\n```', 'let a = 1\n'],
]) {
  test(`inside ${JSON.stringify(block)}, it moves behind it`, () => {
    const text = `Start.\n\n${block}\n\nEnd.`
    assert.deepEqual(shown(text, visual(1, after(text, words))), [
      `Start.\n\n${block}\n\n`,
      1,
      'End.',
    ])
  })
}

test('it keeps its place while the reply goes on', () => {
  const place = visual(1, 7)
  assert.deepEqual(shown('Before.', place), ['Before.', 1])
  assert.deepEqual(shown('Before.\n\n', place), ['Before.\n\n', 1])
  assert.deepEqual(shown('Before.\n\nAft', place), ['Before.\n\n', 1, 'Aft'])
})

test('a code block that is still open stays whole', () => {
  const text = 'Look:\n\n```js\nlet a = 1\n\nlet b'
  assert.deepEqual(shown(text, visual(1, after(text, 'a = 1'))), [text, 1])
})

test('positions count characters, as the server does', () => {
  const text = '🙂🙂🙂🙂\n\nA.\n\nB.'
  assert.deepEqual(shown(text, visual(1, 8)), ['🙂🙂🙂🙂\n\nA.\n\n', 1, 'B.'])
})

test('visuals keep their order, and one without a position comes last', () => {
  const text = 'A.\n\nB.'
  assert.deepEqual(
    shown(text, visual(1, null), visual(2, 6), visual(3, 2), visual(4, 2)),
    ['A.\n\n', 3, 4, 'B.', 2, 1]
  )
})

test('only a real footnote keeps the whole reply together', () => {
  const code = 'Letters:\n\n```js\n/[^a-z]/\n```\n\nEnd.'
  const place = visual(1, after(code, 'Letters:'))
  assert.deepEqual(shown(code, place), [
    'Letters:\n\n',
    1,
    '```js\n/[^a-z]/\n```\n\nEnd.',
  ])
  const footnote = 'It grew.[^1]\n\nEnd.\n\n[^1]: By a third.'
  assert.deepEqual(shown(footnote, visual(1, 12)), [footnote, 1])
})
