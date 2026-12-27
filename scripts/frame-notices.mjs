import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

/** The files and folders in which packages keep their notices. */
const NOTICE = /^(licen[cs]e|notice|copying|copyright|third.party)/i

const packageFolder = (file) =>
  file.match(/^.*\/node_modules\/(@[^/]+\/)?[^/]+/)?.[0]

const readPackage = (folder) =>
  JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))

const dependenciesOf = (folder) => {
  const { resolve } = createRequire(join(folder, 'package.json'))
  // By name alone, a package such as https would be the module of Node.
  const findPackage = (name) =>
    resolve
      .paths(`${name}/package.json`)
      .map((modules) => join(modules, name))
      .find(existsSync)
  return Object.keys(readPackage(folder).dependencies ?? {})
    .filter((name) => !name.startsWith('@types/'))
    .map(findPackage)
}

/** A built package can carry its dependencies without a word about it. */
const withDependencies = (folders) => {
  const found = new Set(folders)
  // A set also visits what is added on the way.
  for (const folder of found) {
    dependenciesOf(folder).forEach((dependency) => found.add(dependency))
  }
  return [...found]
}

const readNotices = (path) =>
  statSync(path).isDirectory()
    ? readdirSync(path).flatMap((name) => readNotices(join(path, name)))
    : [readFileSync(path, 'utf8').trim()]

const noticeOf = (folder) => {
  const { name, version, license, repository } = readPackage(folder)
  const texts = readdirSync(folder)
    .filter((entry) => NOTICE.test(entry))
    .flatMap((entry) => readNotices(join(folder, entry)))
  return [
    `${name} ${version} (${license})`,
    ...(repository ? [`Source: ${repository.url ?? repository}`] : []),
    ...texts,
  ].join('\n\n')
}

/** What the licenses of all packages behind these files ask to pass on. */
export const noticesFor = (files) => {
  const folders = new Set(files.map(packageFolder).filter(Boolean))
  const notices = withDependencies(folders).map(noticeOf)
  // npm can install the same version in several folders.
  return [...new Set(notices)].sort().join(`\n\n${'-'.repeat(80)}\n\n`)
}
