import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const result = await build({
  entryPoints: ['src/components/WorkflowManager/downloadWorkflow.ts'],
  bundle: true,
  format: 'cjs',
  write: false,
})

function request(title, filename) {
  const events = []
  const link = { click: () => events.push(['click', link.download, link.href]) }
  const blob = new Blob(['{}'], { type: 'application/json' })
  let cleanup
  const sandbox = {
    module: { exports: {} },
    document: {
      createElement: (tag) => {
        assert.equal(tag, 'a')
        return link
      },
      body: {
        appendChild: (el) => {
          assert.equal(el, link)
          events.push('append')
        },
        removeChild: (el) => {
          assert.equal(el, link)
          events.push('remove')
        },
      },
    },
    URL: {
      createObjectURL: (data) => {
        assert.equal(data, blob)
        return 'blob:fixture'
      },
      revokeObjectURL: (url) => events.push(['revoke', url]),
    },
    setTimeout: (callback, delay) => {
      assert.ok(delay > 0)
      cleanup = callback
    },
  }
  runInNewContext(result.outputFiles[0].text, sandbox)
  const name = sandbox.module.exports.downloadWorkflow(
    17,
    title,
    blob,
    filename
  )
  assert.deepEqual(events, [
    'append',
    ['click', name, 'blob:fixture'],
    'remove',
  ])
  cleanup()
  assert.deepEqual(events.at(-1), ['revoke', 'blob:fixture'])
  return name
}

test('returns the server filename for the dialog and defers URL cleanup', () => {
  assert.equal(request('Different title', 'original.json'), 'original.json')
})
test('a missing header uses a bounded workflow title and JSON extension', () => {
  assert.equal(request('Team Workshop!', ''), 'team-workshop.json')
  assert.equal(request('a'.repeat(90), ''), 'a'.repeat(40) + '.json')
})
test('a title without an ASCII slug still produces a visible name', () => {
  for (const title of ['', '??', '文書']) {
    assert.equal(request(title, '  '), 'workflow-17.json')
  }
})
