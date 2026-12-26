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
      export { default as assistant, assistantEventReceived, assistantSendRequested, selectIsAnswering } from './src/redux/assistantSlice';
      export { default as feedback, openFeedback } from './src/redux/feedbackSlice';
      export { newsListed } from './src/redux/notificationSlice';
      export { openNews } from './src/redux/asyncThunks/askDare';
      export { fetchNotifications, markNewsAsReadThunk, newsSeen, receiveNotification } from './src/redux/asyncThunks/notification';
      export { selectNewsList, selectRunningJob, selectUnseenNews } from './src/redux/hubSelectors';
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
  configureStore,
  assistant,
  assistantEventReceived,
  assistantSendRequested,
  feedback,
  fetchNotifications,
  markNewsAsReadThunk,
  newsListed,
  newsSeen,
  notification,
  openFeedback,
  openNews,
  receiveNotification,
  selectIsAnswering,
  selectNewsList,
  selectRunningJob,
  selectUnseenNews,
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

test('good news about the open page stays in the bell, a problem does not', () => {
  receive({ actionUrl: '/dashboard' })
  assert.deepEqual(shown(), [])
  assert.equal(unread(), 1)
  receive({ id: 2, actionUrl: '/dashboard', category: 'warning', title: 'Bad' })
  assert.deepEqual(shown(), ['Bad'])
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

test('Ask DARE counts what is new, problems first, and shows running jobs', () => {
  receive({ title: 'Running', progress: 40 })
  receive({ id: 2, title: 'Bad', category: 'warning' })
  receive({ id: 3, title: 'Good' })
  assert.deepEqual(
    titles((state) => selectNewsList(state).current),
    ['Bad', 'Good', 'Running']
  )
  assert.equal(titles(selectUnseenNews).length, 2)
  assert.equal(bell().arrivals, 2)
})

test('news that comes in while Ask DARE is open is listed there, not popped up', () => {
  store.dispatch(openFeedback())
  receive({ category: 'warning', title: 'Bad' })
  assert.deepEqual(shown(), [])
  assert.deepEqual(titles(selectUnseenNews), ['Bad'])
})

test('closing the sidebar settles only what it listed', () => {
  receive({ title: 'Good' })
  store.dispatch(newsListed())
  receive({ id: 2, title: 'Later' })
  receive({ title: 'Good, again' })
  store.dispatch(newsSeen())
  assert.equal(unread(), 2)
  store.dispatch(newsListed())
  store.dispatch(newsSeen())
  assert.equal(unread(), 0)
})

const thread = (newsId, ...messages) => ({
  id: 10 + newsId,
  notificationId: newsId,
  messages: messages.map((createdAt, index) => ({
    id: index,
    threadId: 10 + newsId,
    role: 'user',
    content: 'Why?',
    status: 'completed',
    toolCalls: [],
    proposals: [],
    createdAt,
  })),
  usage: { usedToday: 0, dailyLimit: 50 },
})
const asked = () => store.getState().assistant.pendingQuestion !== null

test('opening a problem asks about it once; other news waits for a choice', async () => {
  const createdAt = '2026-12-26T10:00:00Z'
  receive({ category: 'warning', createdAt })
  receive({ id: 2, createdAt })

  answer = () => thread(2)
  await store.dispatch(openNews(2))
  assert.equal(asked(), false)
  answer = () => thread(1)
  await store.dispatch(openNews(1))
  assert.equal(asked(), true)
  answer = () => thread(1, '2026-12-26T10:01:00Z')
  await store.dispatch(openNews(1))
  assert.equal(asked(), false)
  // It failed again since.
  receive({ category: 'warning', createdAt: '2026-12-26T11:00:00Z' })
  await store.dispatch(openNews(1))
  assert.equal(asked(), true)
})

test('two clicks in a row end on the second', async () => {
  receive({ category: 'warning', createdAt: '2026-12-26T10:00:00Z' })
  receive({ id: 2, createdAt: '2026-12-26T10:00:00Z' })
  let arrive
  answer = () => new Promise((resolve) => (arrive = () => resolve(thread(1))))
  const first = store.dispatch(openNews(1))
  answer = () => thread(2)
  await store.dispatch(openNews(2))
  arrive()
  await first
  assert.equal(store.getState().assistant.newsId, 2)
  assert.equal(asked(), false)
})

test('the ring stays with the job that started last', () => {
  receive({ id: 1, progress: 50 })
  receive({ id: 2, progress: 10 })
  receive({ id: 1, progress: 60 })
  assert.equal(selectRunningJob(store.getState()), 10)
})

test('a list that was on its way does not bring back what was read', () => {
  receive({})
  const stale = bell().notifications
  store.dispatch(markNewsAsReadThunk.pending('a', [1]))
  store.dispatch(fetchNotifications.fulfilled(stale, 'b'))
  store.dispatch(markNewsAsReadThunk.fulfilled(undefined, 'a', [1]))
  assert.equal(unread(), 0)
})

test('an answer under way stays with its chat', async () => {
  receive({ createdAt: '2026-12-26T10:00:00Z' })
  receive({ id: 2, createdAt: '2026-12-26T10:00:00Z' })
  const reply = (content, status) => ({
    ...thread(1, '2026-12-26T10:01:00Z').messages[0],
    id: 5,
    role: 'assistant',
    content,
    status,
  })
  const open = async (id, ...messages) => {
    const opened = thread(id)
    answer = () => ({ ...opened, messages })
    await store.dispatch(openNews(id))
  }
  const answering = () => selectIsAnswering(store.getState())
  await open(1)
  store.dispatch(assistantSendRequested(11))
  await open(2)
  assert.equal(answering(), false)
  // The server calls an answer it is still writing cut off.
  await open(1, reply('', 'failed'))
  assert.equal(answering(), true)
  assert.equal(store.getState().assistant.messages[0].status, 'streaming')
  await open(2)
  store.dispatch(
    assistantEventReceived({
      type: 'assistant_message',
      message: reply('Done', 'completed'),
    })
  )
  assert.deepEqual(store.getState().assistant.messages, [])
  assert.equal(store.getState().assistant.answeringThreadId, null)
})
