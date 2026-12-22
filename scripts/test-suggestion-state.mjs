import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { build } from 'esbuild'

// Bundle the real reducers and action creators; block HTTP and sockets at the transport boundary.
const bundle = await build({
  stdin: {
    contents: `
      export { default as reducer } from './src/redux/suggestionSlice';
      export * from './src/redux/suggestionSlice';
      export * from './src/redux/asyncThunks/suggestion';
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  // Vite injects this at build time; src/config/environment.ts reads it.
  define: {
    'import.meta.env': JSON.stringify({ VITE_APP_ENVIRONMENT: 'local' }),
  },
  plugins: [
    {
      name: 'block-http',
      setup(builder) {
        builder.onResolve(
          { filter: /^(@\/utils\/requests|axios|socket\.io-client)$/ },
          () => ({
            path: 'requests',
            namespace: 'test',
          })
        )
        builder.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          contents:
            'export async function baseRequest() { throw new Error("HTTP unavailable") }; export const isAxiosError = () => false; export const io = () => { throw new Error("Sockets unavailable") }; export default baseRequest',
          loader: 'js',
        }))
      },
    },
  ],
})
// The session module reads its id as it loads.
globalThis.localStorage = { getItem: () => null }
const { reducer, answerSuggestion, fetchSuggestions, suggestionsPageEntered } =
  await import(
    `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
  )

const suggestion = (subject, level = 'important') => ({
  kind: 'files_failed',
  subject,
  level,
  title: '1 file failed',
  detail: '',
  action: { type: 'ask', label: 'See why', target: 'Why?' },
})
const run = (...actions) =>
  actions.reduce(reducer, reducer(undefined, { type: '@@init' }))
const asked = (id) => fetchSuggestions.pending(id, '/files')
const arrived = (id, ...items) =>
  fetchSuggestions.fulfilled(items, id, '/files')
const dismissed = (item) =>
  answerSuggestion.pending('a', { suggestion: item, answer: 'dismissed' })

test('a response on its way does not bring back what was dismissed', () => {
  const item = suggestion('1')
  const state = run(
    asked('one'),
    arrived('one', item),
    asked('two'),
    dismissed(item),
    arrived('two', item)
  )
  assert.deepEqual(state.items, [])
  assert.equal(state.card, null)
})

test('only the latest request is shown', () => {
  const state = run(
    asked('old'),
    asked('new'),
    arrived('new', suggestion('new')),
    arrived('old', suggestion('old'))
  )
  assert.deepEqual(
    state.items.map((item) => item.subject),
    ['new']
  )
})

test('a card opens once, on whichever page it is raised first', () => {
  const item = suggestion('1')
  const first = run(asked('one'), arrived('one', item))
  assert.equal(first.card, 'files_failed:1')
  const later = [
    suggestionsPageEntered(),
    asked('two'),
    arrived('two', item),
  ].reduce(reducer, first)
  assert.equal(later.card, null)
  assert.equal(later.items.length, 1)
})

test('a tip never opens a card', () => {
  const state = run(asked('one'), arrived('one', suggestion('1', 'tip')))
  assert.equal(state.card, null)
})
