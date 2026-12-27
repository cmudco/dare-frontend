import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { flawsIn, flawsOfChoices, recorded } from './flaws.mjs'
import {
  ask,
  atOnce,
  DARK,
  openFrame,
  readSource,
  waitForPreview,
} from './harness.mjs'

const folder = new URL('sources/', import.meta.url)

/** Draws a source in both modes, and with every choice that it offers. */
const check = async (kind, name, width) => {
  const source = await readSource(kind, name)
  const { page, frame, error } = await openFrame({
    kind,
    source: recorded(kind, source),
    width,
  })
  assert.equal(error, null, name)
  if (['slides', 'document'].includes(kind)) await waitForPreview(frame)
  assert.deepEqual(await flawsIn(frame, source), [], name)
  await ask(page, { type: 'dare:theme', tokens: DARK, dark: true })
  assert.deepEqual(await flawsIn(frame, source), [], `${name}, dark`)
  assert.deepEqual(await flawsOfChoices(frame, source), [], `${name}, choices`)
  await page.close()
}

for (const kind of await readdir(folder)) {
  test(`${kind}: what models write is drawn without flaws`, async () => {
    const files = await readdir(new URL(kind, folder))
    const names = files.map((file) => file.replace('.txt', ''))
    for (const width of [900, 380]) {
      await atOnce(names, (name) => check(kind, name, width))
    }
  })
}
