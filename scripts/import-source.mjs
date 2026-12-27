import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const src = fileURLToPath(new URL('../src', import.meta.url))

/** Bundles these exports of src/, so that Node can import them. */
export const importSource = async (exports) => {
  const { outputFiles } = await build({
    stdin: { contents: exports, resolveDir: src },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
  const code = Buffer.from(outputFiles[0].text).toString('base64')
  return import(`data:text/javascript;base64,${code}`)
}
