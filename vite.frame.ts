import { createHash } from 'node:crypto'
import {
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { build, type Plugin } from 'vite'

const source = resolve('src/frame')
const served = resolve('public/frame')
const entryOf = (part: string) => join(source, part, 'index.ts')

/** Names this state of the parts, so what is served there never changes. */
const frameVersion = () => {
  const hash = createHash('sha256')
  const files = readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => join(parentPath, name))
    .sort()
  for (const file of [...files, resolve('package-lock.json')]) {
    hash.update(readFileSync(file))
  }
  return hash.digest('hex').slice(0, 12)
}

const buildPart = (part: string, outDir: string) =>
  build({
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    resolve: { alias: { '@': resolve('src') } },
    // Library builds leave this to the app that uses them; here there is none.
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      outDir,
      emptyOutDir: false,
      license: { fileName: `${part}.licenses.md` },
      lib: {
        entry: entryOf(part),
        formats: ['iife'],
        name: part,
        fileName: () => `${part}.js`,
      },
    },
  })

/** Builds the parts if they have changed. Open tabs still need older ones. */
const buildFrame = async (keepOlder: boolean) => {
  const version = frameVersion()
  const folder = join(served, version)
  if (!existsSync(folder)) {
    // Under its own name, a folder is always whole. Two servers may build it.
    const unfinished = `${folder}.${process.pid}`
    for (const part of readdirSync(source)) {
      if (existsSync(entryOf(part))) await buildPart(part, unfinished)
    }
    if (existsSync(folder)) rmSync(unfinished, { recursive: true })
    else renameSync(unfinished, folder)
  }
  if (!keepOlder) {
    readdirSync(served)
      .filter((name) => name !== version)
      .forEach((name) => rmSync(join(served, name), { recursive: true }))
  }
  return version
}

/** The parts of the locked frame are there before the page that names them. */
export const frameParts = (): Plugin => ({
  name: 'frame-parts',
  async config(_, { command }) {
    const version = await buildFrame(command === 'build')
    return {
      define: { 'import.meta.env.FRAME_VERSION': JSON.stringify(version) },
    }
  },
})
