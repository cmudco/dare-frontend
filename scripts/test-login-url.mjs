import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const loginUrlFor = async (socraticBooksUrl, search) => {
  const bundle = await build({
    entryPoints: [
      fileURLToPath(new URL('../src/utils/loginUrl.ts', import.meta.url)),
    ],
    bundle: true,
    format: 'esm',
    write: false,
    define: {
      'import.meta.env': JSON.stringify({
        VITE_APP_ENVIRONMENT: 'dare-staging',
        VITE_SOCRATIC_BOOKS_URL: socraticBooksUrl,
      }),
    },
  })
  const { loginUrlAfterEmailLink } = await import(
    `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
  )
  return loginUrlAfterEmailLink(new URLSearchParams(search))
}

const BOOKS = 'https://books.example.org'

test('a Socratic Books link returns to Socratic Books', async () => {
  for (const callback of [BOOKS, `${BOOKS}/`]) {
    assert.equal(
      await loginUrlFor(BOOKS, { callbackurl: callback }),
      `${BOOKS}/login`
    )
  }
  assert.equal(
    await loginUrlFor(`${BOOKS}/`, { callbackurl: BOOKS }),
    `${BOOKS}/login`
  )
})

test('every other link returns to this app', async () => {
  for (const callback of [
    'https://dare.example.org',
    'https://parks.example.org',
    `${BOOKS}.example.net`,
    'None',
    '',
  ]) {
    assert.equal(await loginUrlFor(BOOKS, { callbackurl: callback }), '/login')
  }
  assert.equal(await loginUrlFor(BOOKS, {}), '/login')
  assert.equal(await loginUrlFor(undefined, { callbackurl: BOOKS }), '/login')
  assert.equal(await loginUrlFor('', { callbackurl: '' }), '/login')
})
