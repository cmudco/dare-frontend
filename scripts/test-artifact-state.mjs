import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import test, { beforeEach } from 'node:test'
import { build } from 'esbuild'

// Bundle the real reducers and thunks; block HTTP and sockets.
const bundle = await build({
  stdin: {
    contents: `
      export { configureStore } from '@reduxjs/toolkit';
      export { default as artifact, artifactSaved, closeArtifact, openArtifact, selectCardsIn, selectOpenArtifact, selectVersions, selectVisualsIn } from './src/redux/artifactSlice';
      export { default as conversation, updateActiveConversation, updateConversationHistory } from './src/redux/conversationSlice';
      export { fetchArtifacts, reportArtifact } from './src/redux/asyncThunks/artifact';
      export { regenerateSocketResponse } from './src/redux/asyncThunks/socketMessages';
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  define: {
    'import.meta.env': JSON.stringify({ VITE_APP_ENVIRONMENT: 'local' }),
  },
  plugins: [
    {
      name: 'block-http',
      setup(builder) {
        builder.onResolve(
          { filter: /^(@\/utils\/requests|axios|socket\.io-client)$/ },
          () => ({ path: 'requests', namespace: 'test' })
        )
        builder.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          contents:
            'export async function baseRequest(request) { return globalThis.respond(request) }; export const isAxiosError = () => false; export const io = () => { throw new Error("Sockets unavailable") }; export default baseRequest',
          loader: 'js',
        }))
      },
    },
  ],
})
globalThis.localStorage = { getItem: () => null }
const {
  artifact,
  artifactSaved,
  configureStore,
  conversation,
  fetchArtifacts,
  openArtifact,
  regenerateSocketResponse,
  reportArtifact,
  selectCardsIn,
  selectOpenArtifact,
  selectVersions,
  selectVisualsIn,
  updateActiveConversation,
  updateConversationHistory,
} = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
)

const made = (id, changes = {}) => ({
  id,
  groupId: id,
  kind: 'visual',
  title: 'Park visits',
  version: 1,
  createdAt: '2026-12-27T00:00:00Z',
  content: 'bars({ rows: [] })',
  language: null,
  messageId: 7,
  position: 0,
  conversationId: 'CHAT',
  ...changes,
})

let store
let sent
const ids = (artifacts) => artifacts.map(({ id }) => id)
const visuals = (messageId = '7') =>
  ids(selectVisualsIn(store.getState(), messageId))
const cards = (messageId = '7') =>
  ids(selectCardsIn(store.getState(), messageId))
const opened = () => selectOpenArtifact(store.getState())?.id ?? null

beforeEach(() => {
  sent = []
  const keepSent = () => (next) => (action) => {
    if (typeof action === 'object') sent.push(action)
    return next(action)
  }
  store = configureStore({
    reducer: {
      artifact,
      conversation,
      socket: (state = { connected: true }) => state,
      user: (state = {}) => state,
      featureFlags: (state = { flags: {} }) => state,
    },
    middleware: (defaults) =>
      defaults({ serializableCheck: false }).concat(keepSent),
  })
  store.dispatch(updateActiveConversation({ conversationId: 'CHAT' }))
})
const reports = () =>
  sent
    .filter(({ type }) => type === 'socket/reportArtifact')
    .map(({ payload }) => payload)

test('a visual shows in its reply; anything else is a card and opens', () => {
  store.dispatch(artifactSaved(made(1)))
  assert.deepEqual([visuals(), cards(), opened()], [[1], [], null])
  store.dispatch(artifactSaved(made(2, { kind: 'page' })))
  assert.deepEqual([visuals(), cards(), opened()], [[1], [2], 2])
})

test('an event that comes twice changes nothing the second time', () => {
  const page = made(2, { kind: 'page' })
  store.dispatch(artifactSaved(page))
  store.dispatch(updateActiveConversation({ conversationId: 'CHAT' }))
  const before = store.getState().artifact
  store.dispatch(artifactSaved(page))
  assert.equal(store.getState().artifact, before)
})

test('each reply shows the last version it made itself', () => {
  store.dispatch(artifactSaved(made(1)))
  store.dispatch(artifactSaved(made(2, { groupId: 1, version: 2 })))
  store.dispatch(
    artifactSaved(made(3, { groupId: 1, version: 3, messageId: 9 }))
  )
  assert.deepEqual([visuals('7'), visuals('9')], [[2], [3]])
  assert.deepEqual(ids(selectVersions(store.getState(), 1)), [3, 2, 1])
})

test('what is open closes with its chat', () => {
  store.dispatch(openArtifact(made(2, { kind: 'page' })))
  store.dispatch(updateActiveConversation({ conversationId: 'OTHER' }))
  assert.equal(opened(), null)
  // Its last event can still be on the way.
  store.dispatch(artifactSaved(made(3, { kind: 'page' })))
  assert.equal(opened(), null)
})

test('a list keeps the content that was fetched before', async () => {
  store.dispatch(artifactSaved(made(1)))
  globalThis.respond = () => [made(1, { content: null })]
  await store.dispatch(fetchArtifacts('CHAT'))
  assert.equal(
    store.getState().artifact.artifacts[1].content,
    'bars({ rows: [] })'
  )
})

test('only a version made just now is reported, and once', async () => {
  globalThis.respond = () => [made(1)]
  await store.dispatch(fetchArtifacts('CHAT'))
  store.dispatch(reportArtifact(made(1), null))
  assert.deepEqual(reports(), [])

  store.dispatch(artifactSaved(made(2)))
  store.dispatch(reportArtifact(made(2), 'bars is not defined'))
  store.dispatch(reportArtifact(made(2), null))
  assert.deepEqual(reports(), [
    { conversationId: 'CHAT', artifactId: 2, error: 'bars is not defined' },
  ])
})

test('a reply that is written anew starts without its old visuals', () => {
  store.dispatch(artifactSaved(made(1)))
  store.dispatch(artifactSaved(made(2, { messageId: 9 })))
  const message = { id: 7, message: '', streaming: true, regenerate: true }
  store.dispatch({ type: 'socket/message', payload: message })
  assert.deepEqual([visuals('7'), visuals('9')], [[], [2]])
})

test('regenerating sends the skill of the question', async () => {
  store.dispatch(
    updateConversationHistory([
      { id: 5, senderType: 1, message: 'Draw it', skill: 'visual' },
      { id: 6, senderType: 2, message: 'Here' },
      { id: 7, senderType: 1, message: 'Why?' },
      { id: 8, senderType: 2, message: 'Because' },
    ])
  )
  await store.dispatch(regenerateSocketResponse({ messageId: 6 }))
  await store.dispatch(regenerateSocketResponse({ messageId: 8 }))
  const skills = sent
    .filter(({ type }) => type === 'socket/regenerate')
    .map(({ payload }) => payload.skill)
  assert.deepEqual(skills, ['visual', undefined])
})
