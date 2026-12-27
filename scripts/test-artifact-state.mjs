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
      export { default as artifact, artifactSaved, changeSource, closeArtifact, discardChanges, openArtifact, selectCardsIn, selectHasUnsaved, selectMadeBefore, selectMadeByStep, selectOpenArtifact, selectVersions, selectVisualsIn, startEditing } from './src/redux/artifactSlice';
      export { default as conversation, clearEnsemble, setEnsembleChairman, selectSkillBehind, setEnsembleDepth, toggleEnsembleResponder, updateActiveConversation, updateConversationHistory, updateSelectedModel } from './src/redux/conversationSlice';
      export { fetchArtifacts, openSnippetArtifact, reportArtifact, saveArtifactContent } from './src/redux/asyncThunks/artifact';
      export { deleteConversation, getConversations, saveModelSettings, sendMessage } from './src/redux/asyncThunks/conversation';
      export { deleteProject } from './src/redux/asyncThunks/project';
      export { receiveArtifact, receiveRun } from './src/redux/asyncThunks/receivedArtifacts';
      export { regenerateSocketResponse } from './src/redux/asyncThunks/socketMessages';
      export { default as workflowBuilder, stepError, workflowSubscribed } from './src/redux/workflowBuilder';
      export { AssistantEventSchema } from './src/schemas/assistantSocket';
      export { WorkflowEventSchema } from './src/schemas/workflowSocket';
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  loader: { '.css': 'empty' },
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
  AssistantEventSchema,
  artifact,
  artifactSaved,
  changeSource,
  clearEnsemble,
  closeArtifact,
  configureStore,
  conversation,
  deleteConversation,
  deleteProject,
  discardChanges,
  fetchArtifacts,
  getConversations,
  openArtifact,
  openSnippetArtifact,
  receiveArtifact,
  receiveRun,
  regenerateSocketResponse,
  reportArtifact,
  saveArtifactContent,
  saveModelSettings,
  selectCardsIn,
  selectHasUnsaved,
  selectMadeBefore,
  selectMadeByStep,
  selectOpenArtifact,
  selectSkillBehind,
  selectVersions,
  selectVisualsIn,
  sendMessage,
  setEnsembleChairman,
  setEnsembleDepth,
  startEditing,
  stepError,
  toggleEnsembleResponder,
  updateActiveConversation,
  updateConversationHistory,
  updateSelectedModel,
  workflowBuilder,
  workflowSubscribed,
  WorkflowEventSchema,
} = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
)

const made = (id, changes = {}) => ({
  id,
  groupId: id,
  kind: 'visual',
  title: 'Park visits',
  version: 1,
  content: 'bars({ rows: [] })',
  language: null,
  messageId: 7,
  isDraft: false,
  position: 0,
  conversationId: 'CHAT',
  ...changes,
})

// Only now: libraries in the bundle take these for a whole browser.
globalThis.HTMLTextAreaElement = class {}
globalThis.document = { activeElement: null }
globalThis.window = globalThis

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
      featureFlags: (state = { flags: { enableEnsemble: true } }) => state,
      workflowBuilder,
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

test('a reply that is written anew keeps what it made before as drafts', () => {
  store.dispatch(artifactSaved(made(1)))
  store.dispatch(artifactSaved(made(2, { messageId: null })))
  store.dispatch(artifactSaved(made(3, { messageId: 9 })))
  const message = { id: '7', message: '', streaming: true, regenerate: true }
  store.dispatch({ type: 'socket/message', payload: message })
  store.dispatch(artifactSaved(made(4, { groupId: 1, version: 2 })))
  const before = (id) => ids(selectMadeBefore(store.getState(), id))
  assert.deepEqual([visuals('7'), before('7')], [[4], [1]])
  assert.deepEqual([visuals('9'), before('9')], [[3], []])
})

test('what is open closes with its chat, and a late event changes nothing', () => {
  store.dispatch(openArtifact(made(2, { kind: 'page' })))
  store.dispatch(updateActiveConversation({ conversationId: 'OTHER' }))
  assert.equal(opened(), null)
  const own = made(3, { kind: 'page', conversationId: 'OTHER' })
  store.dispatch(receiveArtifact(own))
  store.dispatch(receiveArtifact(made(4, { kind: 'page' })))
  assert.equal(opened(), 3)
})

test('a version made meanwhile does not take the source being edited away', () => {
  store.dispatch(openArtifact(made(2, { kind: 'page' })))
  store.dispatch(startEditing())
  store.dispatch(artifactSaved(made(3, { groupId: 2, kind: 'page' })))
  assert.deepEqual([opened(), store.getState().artifact.isEditing], [2, true])
})

test('typed text stays with its version until it is saved or discarded', async () => {
  const [first, second] = [2, 3].map((id) => made(id, { kind: 'page' }))
  const seen = (page) => {
    store.dispatch(openArtifact(page))
    const { isEditing, unsaved } = store.getState().artifact
    return [isEditing, unsaved[page.id]?.content]
  }
  for (const page of [first, second]) {
    store.dispatch(openArtifact(page))
    store.dispatch(startEditing())
    store.dispatch(changeSource({ artifactId: page.id, content: page.title }))
  }
  store.dispatch(updateActiveConversation({ conversationId: 'OTHER' }))
  store.dispatch(updateActiveConversation({ conversationId: 'CHAT' }))
  assert.deepEqual(seen(first), [true, first.title])
  assert.deepEqual(seen(second), [true, second.title])

  store.dispatch(discardChanges(second.id))
  assert.deepEqual(seen(second), [false, undefined])
  globalThis.respond = () => made(5, { groupId: 2, kind: 'page', version: 2 })
  seen(first)
  await store.dispatch(
    saveArtifactContent({ artifactId: first.id, content: first.title })
  )
  assert.deepEqual([opened(), selectHasUnsaved(store.getState())], [5, false])
  assert.deepEqual(seen(first), [false, undefined])

  store.dispatch(changeSource({ artifactId: first.id, content: 'x' }))
  store.dispatch(changeSource({ artifactId: first.id, content: first.content }))
  assert.equal(selectHasUnsaved(store.getState()), false)
})

test('typed text goes with a deleted chat, also with one in a project', async () => {
  const type = (id, conversationId) => {
    store.dispatch(updateActiveConversation({ conversationId }))
    store.dispatch(openArtifact(made(id, { kind: 'page', conversationId })))
    store.dispatch(changeSource({ artifactId: id, content: 'a' }))
  }
  const left = () => Object.keys(store.getState().artifact.unsaved)
  globalThis.respond = () => ({
    results: [
      { conversationId: 'CHAT', project: null },
      { conversationId: 'KEPT', project: 4 },
      { conversationId: 'DELETED', project: 5 },
    ],
  })
  await store.dispatch(getConversations())
  type(1, 'CHAT')
  type(2, 'KEPT')
  type(3, 'DELETED')
  type(4, null)
  await store.dispatch(deleteConversation('CHAT'))
  assert.deepEqual(left(), ['2', '3', '4'])
  for (const [projectId, deleteConversations] of [
    [4, false],
    [5, true],
  ])
    await store.dispatch(deleteProject({ projectId, deleteConversations }))
  assert.deepEqual(left(), ['2', '4'])
})

test('a save that runs is known wherever its version is opened again', async () => {
  const page = made(2, { kind: 'page' })
  const saving = () => store.getState().artifact.savingIds
  store.dispatch(openArtifact(page))
  store.dispatch(changeSource({ artifactId: 2, content: 'a' }))
  globalThis.respond = () => {
    store.dispatch(closeArtifact())
    store.dispatch(openArtifact(page))
    assert.deepEqual(saving(), [2])
    throw new Error('500')
  }
  await store.dispatch(saveArtifactContent({ artifactId: 2, content: 'a' }))
  assert.deepEqual([saving(), selectHasUnsaved(store.getState())], [[], true])
})

test('an answer that comes late opens nothing', async () => {
  const page = made(2, { kind: 'page' })
  const save = async (meanwhile) => {
    store.dispatch(openArtifact(page))
    store.dispatch(changeSource({ artifactId: 2, content: 'a' }))
    globalThis.respond = () => {
      store.dispatch(meanwhile)
      return made(5, { groupId: 2, kind: 'page', version: 2 })
    }
    await store.dispatch(saveArtifactContent({ artifactId: 2, content: 'a' }))
    return opened()
  }
  assert.equal(await save(closeArtifact()), null)
  assert.equal(await save(openArtifact(made(3, { kind: 'page' }))), 3)
  assert.equal(await save(startEditing()), 5)

  globalThis.respond = () => {
    store.dispatch(updateActiveConversation({ conversationId: 'OTHER' }))
    return made(6, { kind: 'code' })
  }
  const snippet = { conversationId: 'CHAT', request: {}, isEditing: true }
  await store.dispatch(openSnippetArtifact(snippet))
  assert.equal(store.getState().artifact.openArtifactId, null)
})

test('a page does not cover what is being typed on a narrow window', () => {
  const matches = (value) => () => ({ matches: value })
  const box = (value) => Object.assign(new HTMLTextAreaElement(), { value })
  const opensWith = (id, isWide, activeElement) => {
    Object.assign(globalThis, { matchMedia: matches(isWide) })
    globalThis.document.activeElement = activeElement
    store.dispatch(closeArtifact())
    store.dispatch(receiveArtifact(made(id, { kind: 'page' })))
    globalThis.document.activeElement = null
    return opened() === id
  }
  assert.deepEqual(
    [
      opensWith(2, false, box('And the')),
      opensWith(3, false, box('')),
      opensWith(4, false, null),
      opensWith(5, true, box('And the')),
    ],
    [false, true, true, true]
  )
  assert.deepEqual(cards(), [2, 3, 4, 5])
})

test('what a chat made goes with it, what a workflow made stays', () => {
  store.dispatch(artifactSaved(made(1)))
  store.dispatch(
    artifactSaved(made(2, { conversationId: null, messageId: null }))
  )
  store.dispatch(openArtifact(made(3, { kind: 'page' })))
  store.dispatch(updateActiveConversation({ conversationId: 'CHAT' }))
  assert.deepEqual([visuals(), opened()], [[1], 3])
  store.dispatch(updateActiveConversation({ conversationId: 'OTHER' }))
  assert.deepEqual(Object.keys(store.getState().artifact.artifacts), ['2'])
})

test('a list that did not load can be loaded again', async () => {
  const failed = () => store.getState().artifact.failedChatId
  globalThis.respond = () => Promise.reject(new Error('500'))
  await store.dispatch(fetchArtifacts('CHAT'))
  assert.equal(failed(), 'CHAT')
  globalThis.respond = () => [made(1)]
  await store.dispatch(fetchArtifacts('CHAT'))
  assert.deepEqual([failed(), visuals()], [null, [1]])
})

test('a step lists what it made in its newest version, also when it fails', () => {
  const inRun = { conversationId: null, messageId: null }
  const steps = () => store.getState().workflowBuilder.execution.currentRun
  const madeBy = (nodeId) =>
    ids(
      selectMadeByStep(store.getState(), steps().nodeStates[nodeId].artifactIds)
    )
  store.dispatch(updateActiveConversation(null))
  const run = {
    id: 5,
    status: 'running',
    nodeStates: { a: { artifacts: [made(1, inRun)] }, b: {} },
  }
  store.dispatch(
    workflowSubscribed({
      workflowId: 1,
      latestRun: store.dispatch(receiveRun(run)),
    })
  )
  store.dispatch(
    receiveArtifact({ ...made(2, inRun), nodeId: 'b', workflowRunId: 5 })
  )
  store.dispatch(stepError({ nodeId: 'b', error: 'No', workflowRunId: 5 }))
  assert.deepEqual([madeBy('a'), madeBy('b')], [[1], [2]])

  store.dispatch(openArtifact(made(3, { ...inRun, groupId: 1, version: 2 })))
  assert.deepEqual(madeBy('a'), [3])
})

test('a step may bring a kind that this tab does not know yet', () => {
  const event = {
    ...made(1, { kind: 'poster', conversationId: null }),
    type: 'artifact_saved',
    workflowRunId: 5,
    nodeId: 'a',
    runStepId: 9,
  }
  assert.equal(WorkflowEventSchema.safeParse(event).success, true)
  assert.equal(
    WorkflowEventSchema.safeParse({ ...event, kind: 5 }).success,
    false
  )
})

test('a call that was refused ends, with no arguments to read', () => {
  const refused = {
    type: 'tool_call_result',
    toolCallId: 'x',
    toolName: 'make',
    status: 'cancelled',
  }
  const step = { workflowRunId: 5, nodeId: 'a', runStepId: 9, round: 1 }
  const tool = { serverSlug: 'dare', origin: 'dare' }
  const stored = { ...refused, ...tool, arguments: null }
  const completed = {
    type: 'step_completed',
    nodeId: 'a',
    status: 'completed',
    response: '',
  }
  for (const [schema, event] of [
    [AssistantEventSchema, refused],
    [WorkflowEventSchema, { ...refused, ...step, ...tool }],
    [
      WorkflowEventSchema,
      { ...completed, metadata: { toolCalls: [stored] }, workflowRunId: 5 },
    ],
  ])
    assert.deepEqual(schema.safeParse(event).error?.issues, undefined)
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

test('the server knows the skill of a saved question; a reply finds it too', async () => {
  store.dispatch(
    updateConversationHistory([
      { id: 5, senderType: 1, message: 'Draw it', skill: 'visual' },
      { id: 6, senderType: 2, message: 'Here' },
      { id: 7, senderType: 2, message: 'And another' },
      { id: 8, senderType: 1, message: 'Why?' },
      { id: 9, senderType: 2, message: 'Because' },
    ])
  )
  await store.dispatch(regenerateSocketResponse({ messageId: 6 }))
  const { payload } = sent.find(({ type }) => type === 'socket/regenerate')
  assert.equal('skill' in payload, false)
  assert.deepEqual(
    [6, 7, 9].map((id) => selectSkillBehind(store.getState(), id)),
    ['visual', 'visual', undefined]
  )
})

test('a skill is sent only to a model that can use tools', async () => {
  const models = [
    { id: '1', supportsTools: false },
    { id: '2', supportsTools: true },
    { id: '3' },
  ]
  store.dispatch({
    type: 'conversation/getAvailableModels/fulfilled',
    payload: { models, wallet: null },
  })
  store.dispatch(
    updateActiveConversation({ conversationId: 'CHAT', artifactsEnabled: true })
  )
  const sentWith = async (selectedModel, chairmanId) => {
    sent = []
    store.dispatch(clearEnsemble())
    store.dispatch(updateSelectedModel(selectedModel))
    if (chairmanId) {
      store.dispatch(setEnsembleDepth('council'))
      store.dispatch(toggleEnsembleResponder('3'))
      store.dispatch(setEnsembleChairman(chairmanId))
    }
    await store.dispatch(sendMessage({ message: 'Draw it', skill: 'visual' }))
    return sent.find(({ type }) => type === 'socket/sendMessage').payload.skill
  }
  assert.equal(await sentWith('1'), undefined)
  assert.equal(await sentWith('2'), 'visual')
  assert.equal(await sentWith('3'), 'visual')
  assert.equal(await sentWith('1', '2'), 'visual')
  assert.equal(await sentWith('2', '1'), undefined)
})

test('a chat is just text until its switch or a picked skill turns it on', async () => {
  const saved = []
  globalThis.respond = async ({ data }) => {
    saved.push(data)
    return { conversationId: 'CHAT', ...data }
  }
  const sentWith = async (skill) => {
    await store.dispatch(sendMessage({ message: 'Park visits', skill }))
    const { payload } = sent.findLast(
      ({ type }) => type === 'socket/sendMessage'
    )
    return payload.artifacts_enabled
  }

  assert.equal(await sentWith(null), false)
  assert.equal(await sentWith('page'), false)
  assert.equal(await sentWith('page'), true)
  assert.equal(await sentWith(null), true)
  store.dispatch(saveModelSettings({ artifactsEnabled: false }))
  assert.equal(await sentWith(null), false)
  assert.deepEqual(saved, [
    { artifactsEnabled: true },
    { artifactsEnabled: false },
  ])
})
