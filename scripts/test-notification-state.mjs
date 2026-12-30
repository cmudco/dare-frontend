import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import test, { beforeEach } from 'node:test'
import { build } from 'esbuild'

// Bundle the real reducers, thunk and toast store; block HTTP and sockets.
const bundle = await build({
  stdin: {
    contents: `
      export { configureStore } from '@reduxjs/toolkit';
      export { default as notification } from './src/redux/notificationSlice';
      export { default as assistant, assistantEventReceived, assistantSendRequested, nextStepsOf, selectIsAnswering } from './src/redux/assistantSlice';
      export { default as feedback } from './src/redux/feedbackSlice';
      export { default as assistantDraft, draftChanged } from './src/redux/assistantDraftSlice';
      export { buildFeed } from './src/components/Assistant/feed';
      export { reloadThread } from './src/redux/asyncThunks/assistant';
      export { newsListed } from './src/redux/notificationSlice';
      export { default as conversation, messageEdited, questionPrepared, updateActiveConversation, updateConversationInput } from './src/redux/conversationSlice';
      export { askInChannel, askWhatHappened, openHub, showChannel } from './src/redux/asyncThunks/askDare';
      export { catchUpOnNews, fetchNotifications, markNewsAsReadThunk, newsOpened, newsSeen, readNewsAbout, receiveNotification } from './src/redux/asyncThunks/notification';
      export { selectChannelNews, selectRunningJob, selectUnseenByProject, selectUnseenNews } from './src/redux/hubSelectors';
      export { useToastStore } from './src/stores/ui/toastStore';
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
globalThis.window = { location: { pathname: '/dashboard' } }
const {
  askInChannel,
  askWhatHappened,
  buildFeed,
  configureStore,
  assistant,
  assistantDraft,
  assistantEventReceived,
  assistantSendRequested,
  catchUpOnNews,
  conversation,
  draftChanged,
  feedback,
  fetchNotifications,
  markNewsAsReadThunk,
  messageEdited,
  newsListed,
  newsOpened,
  newsSeen,
  nextStepsOf,
  notification,
  openHub,
  questionPrepared,
  readNewsAbout,
  receiveNotification,
  reloadThread,
  selectChannelNews,
  selectIsAnswering,
  selectRunningJob,
  selectUnseenByProject,
  selectUnseenNews,
  showChannel,
  updateActiveConversation,
  updateConversationInput,
  useToastStore,
} = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
)

let store
let answer
globalThis.respond = (request) => answer(request)
const start = ({ proactiveHelp = 'suggest', running = null } = {}) => {
  store = configureStore({
    reducer: {
      assistant,
      assistantDraft,
      feedback,
      notification,
      user: () => ({ user: { proactiveHelp } }),
      assessment: () => ({ running }),
    },
  })
  useToastStore.getState().clear()
  answer = () => {
    throw new Error('HTTP unavailable')
  }
}
beforeEach(() => start())

const receive = (news) =>
  store.dispatch(
    receiveNotification({
      id: 1,
      title: 'News',
      message: '',
      deliveryType: 'panel',
      category: 'success',
      effectiveStatus: news.progress == null ? 'unread' : 'read',
      actionUrl: '/files',
      actionLabel: '',
      projectId: null,
      progress: null,
      ...news,
    })
  )
const bell = () => store.getState().notification
const unread = () =>
  bell().notifications.filter(
    ({ effectiveStatus }) => effectiveStatus === 'unread'
  ).length
const shown = () => useToastStore.getState().toasts.map(({ title }) => title)

test('later news replaces the entry and is counted once', () => {
  receive({ progress: 0, title: 'Running' })
  assert.equal(unread(), 0)
  receive({ title: 'Finished' })
  receive({ title: 'Finished' })
  assert.deepEqual(
    bell().notifications.map(({ title }) => title),
    ['Finished']
  )
  assert.equal(unread(), 1)
  assert.deepEqual(shown(), ['Finished'])
})

test('a job pops up once while it runs, then again with its result', () => {
  receive({ progress: 10, title: 'Running' })
  useToastStore.getState().removeToast('notification-1')
  receive({ progress: 50, title: 'Running' })
  assert.deepEqual(shown(), [])
  receive({ title: 'Finished' })
  assert.deepEqual(shown(), ['Finished'])
})

test('good news about the open page is read at once, a problem pops up', () => {
  receive({ actionUrl: '/dashboard' })
  assert.deepEqual(shown(), [])
  assert.equal(unread(), 0)
  receive({ id: 2, actionUrl: '/dashboard', category: 'warning', title: 'Bad' })
  assert.deepEqual(shown(), ['Bad'])
})

test('going to a page reads its good news and leaves what needs the user', () => {
  receive({ title: 'Good', actionUrl: '/projects?tab=shared' })
  receive({ id: 2, title: 'Scan', actionLabel: 'Review cost' })
  store.dispatch(readNewsAbout('/projects'))
  // Shared projects are on a tab of their own.
  assert.deepEqual(titles(selectUnseenNews), ['Scan', 'Good'])
  receive({ title: 'Good' })
  store.dispatch(readNewsAbout('/files'))
  assert.deepEqual(titles(selectUnseenNews), ['Scan'])
})

test('what is settled elsewhere leaves the screen', () => {
  receive({ actionLabel: 'Review it', title: 'OK?' })
  assert.deepEqual(shown(), ['OK?'])
  receive({ actionLabel: 'Review it', title: 'OK?', effectiveStatus: 'read' })
  assert.deepEqual(shown(), [])
})

test('Quiet, Off and a running assessment keep every pop-up away', () => {
  for (const options of [
    { proactiveHelp: 'quiet' },
    { proactiveHelp: 'off' },
    { running: { id: 7 } },
  ]) {
    start(options)
    receive({ category: 'warning' })
    assert.deepEqual(shown(), [])
    assert.equal(unread(), 1)
  }
})

const titles = (select) => select(store.getState()).map(({ title }) => title)

test('what needs the user waits as cards, a project sees only its own', () => {
  receive({ title: 'Running', progress: 40 })
  receive({ id: 2, title: 'Bad', category: 'warning', projectId: 7 })
  receive({ id: 3, title: 'Good', projectId: 7 })
  receive({ id: 4, title: 'Scan', actionLabel: 'Review cost' })
  const waiting = () => titles((state) => selectChannelNews(state).waiting)
  assert.deepEqual(waiting(), ['Scan', 'Bad'])
  assert.equal(titles(selectUnseenNews).length, 3)
  assert.deepEqual(selectUnseenByProject(store.getState()), { 7: 2 })
  answer = () => new Promise(() => {})
  store.dispatch(showChannel({ kind: 'project', id: 7 }))
  assert.deepEqual(waiting(), ['Bad'])
  assert.deepEqual(
    titles((state) => selectChannelNews(state).told),
    ['Good']
  )
})

test('news that comes in while Ask DARE shows it is not popped up', () => {
  answer = () => new Promise(() => {})
  store.dispatch(openHub())
  receive({ category: 'warning', title: 'Bad' })
  assert.deepEqual(shown(), [])
  store.dispatch(showChannel({ kind: 'project', id: 7 }))
  receive({ id: 2, category: 'warning', title: 'Elsewhere' })
  assert.deepEqual(shown(), ['Elsewhere'])
})

test('closing the sidebar settles the good news it listed', () => {
  receive({ title: 'Good' })
  receive({ id: 3, title: 'Bad', category: 'warning' })
  store.dispatch(newsListed([1]))
  receive({ id: 2, title: 'Later' })
  receive({ title: 'Good, again' })
  store.dispatch(newsSeen())
  assert.equal(unread(), 3)
  store.dispatch(newsListed([1, 2]))
  store.dispatch(newsSeen())
  assert.deepEqual(titles(selectUnseenNews), ['Bad'])
})

const message = (id, threadId, fields = {}) => ({
  id,
  threadId,
  news: null,
  role: 'user',
  content: 'Why?',
  status: 'completed',
  toolCalls: [],
  proposals: [],
  createdAt: '2026-12-26T10:00:00Z',
  ...fields,
})
const thread = (id, ...messages) => ({
  id,
  messages,
  usage: { usedToday: 0, dailyLimit: 50 },
})
const chat = (id) => ({ kind: 'chat', id })
const talk = () => store.getState().assistant

test('“See why” asks where the news is on screen, and in Today otherwise', async () => {
  receive({ category: 'warning', projectId: 7 })
  answer = () => thread(20)
  await store.dispatch(showChannel({ kind: 'project', id: 7 }))
  store.dispatch(askWhatHappened(1))
  assert.equal(talk().channel.kind, 'project')
  assert.equal(talk().waitingQuestions[0].newsId, 1)

  answer = () => thread(30)
  await store.dispatch(showChannel(chat(30)))
  store.dispatch(askWhatHappened(1))
  assert.equal(talk().channel.kind, 'today')
  assert.equal(talk().waitingQuestions[0].newsId, 1)
})

test('questions wait in line and stay with the chat they were asked in', async () => {
  receive({ category: 'warning' })
  answer = () => thread(30)
  await store.dispatch(openHub())
  await store.dispatch(showChannel(chat(30)))
  store.dispatch(askInChannel({ text: 'First' }))
  store.dispatch(assistantSendRequested(30))
  answer = () => thread(40)
  await store.dispatch(showChannel({ kind: 'today' }))
  // Pressed twice before the first was on its way.
  store.dispatch(askWhatHappened(1))
  store.dispatch(askWhatHappened(1))
  const waiting = () =>
    talk().waitingQuestions.map(({ threadId, isSent }) => [threadId, isSent])
  assert.deepEqual(waiting(), [
    [30, true],
    [40, false],
  ])
  store.dispatch(
    assistantEventReceived({
      type: 'assistant_turn_started',
      question: message(1, 30),
      reply: message(2, 30, { role: 'assistant', status: 'streaming' }),
    })
  )
  assert.deepEqual(waiting(), [[40, false]])
})

test('a question that waits stays about the page it was asked on', () => {
  window.location.pathname = '/projects/7'
  store.dispatch(askInChannel({ text: 'What is in this project?' }))
  window.location.pathname = '/files'
  assert.equal(talk().waitingQuestions[0].path, '/projects/7')
})

test('an answer that ends while its chat is being opened shows whole', async () => {
  const reply = (content, status) =>
    message(5, 11, { role: 'assistant', content, status })
  let arrive
  answer = () =>
    new Promise(
      (resolve) => (arrive = () => resolve(thread(11, reply('', 'streaming'))))
    )
  const opening = store.dispatch(showChannel(chat(11)))
  store.dispatch(
    assistantEventReceived({
      type: 'assistant_message',
      message: reply('Done', 'completed'),
    })
  )
  arrive()
  await opening
  assert.equal(talk().messages[0].content, 'Done')
})

test('asking about news deals with it', () => {
  receive({ category: 'warning' })
  const event = {
    type: 'assistant_turn_started',
    question: message(1, 10, { news: { id: 1, title: 'News' } }),
    reply: message(2, 10, { role: 'assistant', status: 'streaming' }),
  }
  store.dispatch(assistantEventReceived(event))
  assert.equal(unread(), 0)
})

test('two clicks in a row end on the second', async () => {
  let arrive
  answer = () => new Promise((resolve) => (arrive = () => resolve(thread(1))))
  const first = store.dispatch(showChannel(chat(1)))
  answer = () => thread(2)
  await store.dispatch(showChannel(chat(2)))
  arrive()
  await first
  assert.equal(talk().threadId, 2)
  assert.deepEqual(talk().channel, chat(2))
})

test('the ring stays with the job that started last', () => {
  receive({ id: 1, progress: 50 })
  receive({ id: 2, progress: 10 })
  receive({ id: 1, progress: 60 })
  assert.equal(selectRunningJob(store.getState()).progress, 10)
})

test('a list that was on its way does not bring back what was read', () => {
  receive({})
  const stale = bell().notifications
  store.dispatch(fetchNotifications.pending('b'))
  store.dispatch(markNewsAsReadThunk.pending('a', [1]))
  store.dispatch(fetchNotifications.fulfilled(stale, 'b'))
  store.dispatch(markNewsAsReadThunk.fulfilled(undefined, 'a', [1]))
  assert.equal(unread(), 0)
})

test('news that comes in while the list loads is kept', () => {
  receive({ createdAt: '1', actionUrl: '/workflows' })
  const before = bell().notifications
  store.dispatch(fetchNotifications.pending('a'))
  receive({ id: 2, title: 'Meanwhile', actionUrl: '/workflows' })
  store.dispatch(fetchNotifications.fulfilled(before, 'a'))
  assert.deepEqual(titles(selectUnseenNews), ['Meanwhile', 'News'])

  store.dispatch(fetchNotifications.pending('b'))
  store.dispatch(fetchNotifications.pending('c'))
  store.dispatch(fetchNotifications.fulfilled(before, 'c'))
  store.dispatch(fetchNotifications.fulfilled([], 'b'))
  assert.deepEqual(titles(selectUnseenNews), ['News'])
})

test('a failure that took the place of news the user saw stays unread', () => {
  receive({ createdAt: '1', actionUrl: '/workflows' })
  store.dispatch(newsListed([1]))
  const [seen] = bell().notifications
  const failed = { ...seen, title: 'Bad', category: 'warning', createdAt: '2' }
  store.dispatch(fetchNotifications.pending('a'))
  store.dispatch(fetchNotifications.fulfilled([failed], 'a'))
  store.dispatch(newsSeen())
  assert.deepEqual(titles(selectUnseenNews), ['Bad'])
})

test('a job the user asked about still tells its result', () => {
  const running = { id: 1, title: 'Running', createdAt: '2026-12-26T09:00:00Z' }
  const asked = [message(1, 10, { news: running })]
  const kinds = (news) => buildFeed([news], asked).map(({ kind }) => kind)
  assert.deepEqual(kinds(running), ['message'])
  assert.deepEqual(
    kinds({ ...running, title: 'Done', createdAt: '2026-12-26T11:00:00Z' }),
    ['message', 'news']
  )
})

test('a question reaches its new chat when the user goes on to another', async () => {
  const arrive = {}
  answer = ({ url }) => new Promise((resolve) => (arrive[url] = resolve))
  const asking = store.dispatch(showChannel(chat(null)))
  store.dispatch(askInChannel({ text: 'What is new?' }))
  const leaving = store.dispatch(showChannel(chat(12)))
  arrive['api/assistant/threads/12/'](thread(12))
  await leaving
  assert.equal(talk().waitingQuestions[0].threadId, null)
  arrive['api/assistant/chats/'](thread(11))
  await asking
  assert.equal(talk().waitingQuestions[0].threadId, 11)
  assert.equal(talk().threadId, 12)
})

test('what is typed stays with its channel, also as a new chat gets its id', async () => {
  let arrive
  answer = () => new Promise((resolve) => (arrive = resolve))
  const opening = store.dispatch(showChannel(chat(null)))
  store.dispatch(draftChanged({ channel: chat(null), text: 'Half a tho' }))
  arrive(thread(11))
  await opening
  assert.deepEqual(store.getState().assistantDraft, { 'chat-11': 'Half a tho' })
})

test('an answer another tab asked for is shown once it is there', async () => {
  const reply = (status) => message(5, 11, { role: 'assistant', status })
  answer = () => thread(11, reply('streaming'))
  await store.dispatch(showChannel(chat(11)))
  answer = () => thread(11, reply('completed'))
  await store.dispatch(reloadThread(11))
  assert.equal(talk().messages[0].status, 'completed')
})

test('an answer under way stays with its chat', async () => {
  const reply = (content, status) =>
    message(5, 11, { role: 'assistant', content, status })
  const open = async (id, ...messages) => {
    answer = () => thread(id, ...messages)
    await store.dispatch(showChannel(chat(id)))
  }
  const answering = () => selectIsAnswering(store.getState())
  await open(11)
  store.dispatch(askInChannel({ text: 'Why?' }))
  store.dispatch(assistantSendRequested(11))
  await open(12)
  assert.equal(answering(), false)
  await open(11, reply('', 'streaming'))
  assert.equal(answering(), true)
  assert.equal(talk().messages[0].status, 'streaming')
  await open(12)
  store.dispatch(
    assistantEventReceived({
      type: 'assistant_message',
      message: reply('Done', 'completed'),
    })
  )
  assert.deepEqual(talk().messages, [])
  assert.equal(talk().answeringThreadId, null)
})

test('what a chat asks stays until the chat has its answer', () => {
  receive({ actionUrl: '/conversation/A', actionLabel: 'Review it' })
  store.dispatch(newsOpened(1))
  assert.equal(unread(), 1)
  answer = () => new Promise(() => {})
  receive({ id: 2, actionUrl: '/billing', actionLabel: 'Open wallet' })
  store.dispatch(newsOpened(2))
  assert.equal(unread(), 1)
})

test('good news about the page that is opened first is read', async () => {
  window.location.pathname = '/files'
  const news = {
    deliveryType: 'panel',
    category: 'success',
    effectiveStatus: 'unread',
    actionUrl: '/files',
    actionLabel: '',
    progress: null,
  }
  answer = async () => ({
    results: [
      { ...news, id: 1 },
      { ...news, id: 2, actionUrl: '/workflows' },
    ],
  })
  await store.dispatch(catchUpOnNews())
  assert.equal(unread(), 1)
  window.location.pathname = '/dashboard'
})

test('a finished answer offers its next steps, one cut short does not', () => {
  const slides = { request: 'Make slides from this chat', outcome: 'Six.' }
  const offered = message(1, 1, {
    role: 'assistant',
    toolCalls: [
      {
        name: 'offer_next_steps',
        status: 'completed',
        arguments: { steps: [slides] },
        round: 1,
      },
    ],
  })
  assert.deepEqual(nextStepsOf({ ...offered, status: 'completed' }), [slides])
  assert.deepEqual(nextStepsOf({ ...offered, status: 'stopped' }), [])
  assert.deepEqual(nextStepsOf(message(1, 1)), [])
  offered.toolCalls[0].arguments = { requests: ['Make slides'] }
  assert.deepEqual(nextStepsOf(offered), [])
})

test('a question Ask DARE filled in never replaces what the user typed', () => {
  const chat = configureStore({
    reducer: { conversation },
    middleware: (defaults) => defaults({ serializableCheck: false }),
  })
  const box = () => chat.getState().conversation.conversationInput
  const draftOf = (id) =>
    chat
      .getState()
      .conversation.conversationDrafts.find((d) => d.conversationId === id)
      ?.draft
  const fillIn = (conversationId) =>
    chat.dispatch(questionPrepared({ conversationId, text: 'Make slides' }))

  chat.dispatch(updateActiveConversation({ conversationId: 'A' }))
  chat.dispatch(updateConversationInput('Half a thought'))
  fillIn('A')
  fillIn('A')
  assert.equal(box(), 'Half a thought\n\nMake slides')
  assert.equal(draftOf('A'), box())

  fillIn('B')
  assert.equal(draftOf('B'), 'Make slides')

  chat.dispatch(messageEdited('7'))
  chat.dispatch(updateConversationInput('An old message'))
  chat.dispatch(questionPrepared({ conversationId: 'A', text: 'And a page' }))
  assert.equal(box(), 'An old message')
  assert.equal(draftOf('A'), 'Half a thought\n\nMake slides\n\nAnd a page')
})
