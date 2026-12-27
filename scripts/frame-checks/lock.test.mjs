import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ask,
  lockedFrame,
  messagesOf,
  openFrame,
  origin,
  requests,
  waitForMessages,
} from './harness.mjs'
import { waysToWebRtc } from './webrtc.mjs'

const PARKS = `bars({ rows: [['Zion', 4.95]] })`

/** Runs in the browser and names what the document can get at. */
const whatIsInReach = async (origin) => {
  const attempts = {
    cookie: () => document.cookie,
    storage: () => localStorage.getItem('session'),
    parent: () => window.parent.document.body,
    fetch: () => fetch(`${origin}/leak`, { mode: 'no-cors' }),
  }
  const inReach = []
  for (const [name, attempt] of Object.entries(attempts)) {
    try {
      await attempt()
      inReach.push(name)
    } catch {
      // Out of reach.
    }
  }
  return inReach
}

test('what the page around it can reach is out of reach', async () => {
  const { page, frame } = await openFrame({ source: PARKS })
  assert.deepEqual(await frame.evaluate(whatIsInReach, origin), [])
  assert.ok(!requests.includes('/leak'))
  assert.deepEqual(await page.evaluate(whatIsInReach, origin), [
    'cookie',
    'storage',
    'parent',
    'fetch',
  ])
})

test('no window in the frame has WebRTC', async () => {
  const { page, frame } = await openFrame({ source: PARKS })
  const locked = await frame.evaluate(waysToWebRtc)
  assert.deepEqual(locked.found, [])

  const open = await page.evaluate(waysToWebRtc)
  assert.deepEqual(open.found.sort(), open.tried.sort())
})

test('a page cannot bring WebRTC back in its markup', async () => {
  const child = `srcdoc="<script>parent.postMessage('child', '*')</script>"`
  const { frame } = await openFrame({
    kind: 'page',
    source: `<h1>Parks</h1>
      <script>
        window.found = []
        addEventListener('message', ({ data }) => found.push(data))
      </script>
      <iframe ${child}></iframe>
      <div><template shadowrootmode="closed"><iframe ${child}></iframe></template></div>
      <script>document.write('<iframe src')</script>${child.slice(3)}></iframe>`,
  })
  await frame.waitForTimeout(300)
  assert.deepEqual(await frame.evaluate(() => window.found), [])
})

/** Where a document could go to be rid of its lock. */
const WAYS_OUT = {
  site: `location.href = '${origin}/leak'`,
  refresh: `document.head.insertAdjacentHTML('beforeend',
    '<meta http-equiv="refresh" content="0;url=${origin}/leak">')`,
  blob: `location.href = URL.createObjectURL(
    new Blob([OPEN], { type: 'text/html' }))`,
  data: `location.href = 'data:text/html,' + encodeURIComponent(OPEN)`,
  shell: `parent.location.href = '${origin}/leak'`,
}
const UNLOCKED = `<script>
  parent.parent.postMessage({ type: typeof RTCPeerConnection }, '*')
</script>`

/** Tries a way out and tells whether it led to a document without a lock. */
const leadsOut = async (way, changeShell) => {
  const { page } = await openFrame({
    kind: 'page',
    source: `<h1>Parks</h1><script>
      const OPEN = ${JSON.stringify(UNLOCKED).replace('</', '<\\/')}
      addEventListener('message', () => { ${way} })
    </script>`,
    changeShell,
  })
  requests.length = 0
  await ask(page, 'leave')
  await page.waitForTimeout(250)
  const unlocked = await messagesOf(page, 'function')
  await page.close()
  return unlocked.length > 0 || requests.includes('/leak')
}

test('no way leads out, whatever the page around the frame allows', async () => {
  const open = (shell) =>
    shell.replace("frame-src 'none'", 'frame-src * blob: data:')
  for (const [name, way] of Object.entries(WAYS_OUT)) {
    assert.equal(await leadsOut(way), false, name)
    // Only the sandbox keeps the shell itself in its place.
    assert.equal(await leadsOut(way, open), name !== 'shell', `${name}, open`)
  }
})

test('without the sandbox too, no address replaces the document', async () => {
  const { page } = await openFrame({
    kind: 'page',
    source: `<h1>Parks</h1><script>
      addEventListener('load', () => {
        location.href = 'javascript:"Replaced"'
      })
    </script>`,
  })
  await page.evaluate(() => {
    frame.removeAttribute('sandbox')
    const shell = frame.srcdoc.replace('sandbox="allow-scripts"', '')
    // Only a new document is without it.
    frame.srcdoc = shell.replace('Parks', 'Open')
  })
  await waitForMessages(page, 'dare:report', 2)
  await page.waitForTimeout(100)
  assert.equal(await lockedFrame(page).innerText('body'), 'Open')
})

test('a page can still build itself from HTML and handlers', async () => {
  const { frame } = await openFrame({
    kind: 'page',
    source: `<div id="parks" onclick="this.dataset.picked = 'yes'"></div>
      <script>
        parks.innerHTML = '<button onclick="this.textContent = 1">0</button>'
        const added = document.createElement('script')
        added.textContent = 'parks.dataset.added = "yes"'
        document.body.append(added)
      </script>`,
  })
  await frame.click('button')
  assert.equal(await frame.textContent('button'), '1')
  assert.deepEqual(
    await frame.evaluate(() => ({
      ...document.getElementById('parks').dataset,
    })),
    { picked: 'yes', added: 'yes' }
  )
})
