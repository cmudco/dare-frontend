import { buildFrame } from './frame-parts.mjs'

// A running dev server may still serve an older folder.
console.log(`public/frame/${await buildFrame({ keepOlder: true })}`)
