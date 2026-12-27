import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { noticesFor } from './frame-notices.mjs'

test('notices name each package once, with what it carries along', () => {
  const fileOf = (path) =>
    fileURLToPath(new URL(`../node_modules/${path}`, import.meta.url))
  const text = noticesFor([
    fileURLToPath(new URL('../src/frame/core/index.ts', import.meta.url)),
    fileOf('echarts/core.js'),
    fileOf('echarts/charts.js'),
    fileOf('docx/dist/index.mjs'),
  ])
  const packages = [...text.matchAll(/^(\S+) \d+\.\d+\.\d+ \((.+)\)$/gm)]
  assert.deepEqual(
    packages.map(([, name, license]) => [name, license]),
    [
      ['docx', 'MIT'],
      ['echarts', 'Apache-2.0'],
      ['fflate', 'MIT'],
      ['nanoid', 'MIT'],
      ['tslib', '0BSD'],
      ['zrender', 'BSD-3-Clause'],
    ]
  )
  assert.match(text, /The Apache Software Foundation/)
  assert.match(text, /Copyright 2010-2016 Mike Bostock/)
})
