import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { build } from 'esbuild'

const result = await build({
  stdin: {
    contents: `
 export { default as reducer, resetSourceView, retainListedSelection, selectSourceCounts } from './src/redux/fileSlice'
 `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  platform: 'node',
  bundle: true,
  format: 'esm',
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(process.cwd() + '/package.json');",
  },
  write: false,
  define: {
    'import.meta.env': JSON.stringify({ VITE_APP_ENVIRONMENT: 'local' }),
  },
  plugins: [
    {
      name: 'offline',
      setup(b) {
        b.onResolve({ filter: /^(@\/utils\/requests|axios)$/ }, () => ({
          path: 'requests',
          namespace: 'test',
        }))
        b.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          contents:
            'export function baseRequest(){throw new Error("No HTTP in tests")};export const isAxiosError=()=>false;export default baseRequest',
        }))
      },
    },
  ],
})
globalThis.localStorage = { getItem: () => null }
const { reducer, resetSourceView, retainListedSelection, selectSourceCounts } =
  await import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`
  )
const initial = reducer(undefined, { type: 'init' })
test('source shortcuts remove stale filters and bulk actions', () => {
  const snapshot = {
    ...initial,
    selectedItems: [1],
    selectedTags: [1],
    searchQuery: 'previous',
    mediaTypeFilter: 'audio',
    contentSearch: { query: 'previous', matches: [{ fileId: 1 }] },
  }
  assert.deepEqual(reducer(snapshot, resetSourceView()), initial)
})
test('losing a final tag drops a hidden selection without deselecting other pages', () => {
  const state = { ...initial, selectedItems: [1, 3, 55] }
  assert.deepEqual(
    reducer(state, retainListedSelection([1, 2, 55])).selectedItems,
    [1, 55]
  )
})
test('each tagged file in the active library counts once', () => {
  const files = [
    { tags: [], vectorDbSource: 'local' },
    { tags: [2, 3], vectorDbSource: 'local' },
    { tags: [4], vectorDbSource: 'other' },
  ]
  const counts = selectSourceCounts({
    files: { ...initial, files },
    user: { user: { vectorDb: 'local' } },
  })
  assert.equal(counts.all, 2)
  assert.equal(counts.tagged, 1)
})
