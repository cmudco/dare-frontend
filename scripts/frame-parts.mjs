import { createHash } from 'node:crypto'
import {
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { noticesFor } from './frame-notices.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = join(root, 'src/frame')
const served = join(root, 'public/frame')
const entryOf = (part) => join(source, part, 'index.ts')

/** Names this state of the parts, so what is served there never changes. */
export const frameVersion = () => {
  const hash = createHash('sha256')
  const sources = readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => join(parentPath, name))
    .sort()
  for (const file of [...sources, join(root, 'package-lock.json')]) {
    hash.update(relative(root, file)).update(readFileSync(file))
  }
  return hash.digest('hex').slice(0, 12)
}

/** Builds one part and returns all files it is made of, also fonts in CSS. */
const buildPart = async (part, outDir) => {
  const files = []
  const noteFiles = {
    name: 'note-files',
    buildEnd() {
      files.push(...this.getWatchFiles())
    },
  }
  await build({
    configFile: false,
    root,
    publicDir: false,
    logLevel: 'warn',
    plugins: [noteFiles],
    resolve: { alias: { '@': join(root, 'src') } },
    // Library builds leave this to the app that uses them; here there is none.
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      outDir,
      emptyOutDir: false,
      lib: {
        entry: entryOf(part),
        formats: ['iife'],
        name: part,
        fileName: () => `${part}.js`,
      },
    },
  })
  return files
}

const buildParts = async (folder) => {
  const parts = readdirSync(source).filter((part) => existsSync(entryOf(part)))
  const files = []
  // Under its own name, a folder is always whole.
  const unfinished = `${folder}.unfinished`
  for (const part of parts) files.push(...(await buildPart(part, unfinished)))
  writeFileSync(join(unfinished, 'NOTICES.txt'), noticesFor(files))
  renameSync(unfinished, folder)
}

/** Builds the parts if they have changed. Open tabs still need older ones. */
export const buildFrame = async ({ keepOlder }) => {
  const version = frameVersion()
  const folder = join(served, version)
  if (!existsSync(folder)) await buildParts(folder)
  const older = readdirSync(served).filter((name) => name !== version)
  if (!keepOlder) {
    older.forEach((name) => rmSync(join(served, name), { recursive: true }))
  }
  return version
}

/** Vite plugin: the parts are there before the page, which gets their version. */
export const frameParts = () => ({
  name: 'frame-parts',
  async config(_, { command }) {
    const version = await buildFrame({ keepOlder: command === 'build' })
    return {
      define: { 'import.meta.env.FRAME_VERSION': JSON.stringify(version) },
    }
  },
})
