import { cssLanguage } from '@codemirror/lang-css'
import { htmlLanguage } from '@codemirror/lang-html'
import {
  jsxLanguage,
  tsxLanguage,
  typescriptLanguage,
} from '@codemirror/lang-javascript'
import { StreamLanguage, type Language } from '@codemirror/language'
import {
  c,
  cpp,
  csharp,
  java,
  kotlin,
} from '@codemirror/legacy-modes/mode/clike'
import { go } from '@codemirror/legacy-modes/mode/go'
import { json } from '@codemirror/legacy-modes/mode/javascript'
import { python } from '@codemirror/legacy-modes/mode/python'
import { r } from '@codemirror/legacy-modes/mode/r'
import { ruby } from '@codemirror/legacy-modes/mode/ruby'
import { rust } from '@codemirror/legacy-modes/mode/rust'
import { shell } from '@codemirror/legacy-modes/mode/shell'
import { standardSQL } from '@codemirror/legacy-modes/mode/sql'
import { swift } from '@codemirror/legacy-modes/mode/swift'
import { xml } from '@codemirror/legacy-modes/mode/xml'
import { yaml } from '@codemirror/legacy-modes/mode/yaml'

/** By the ending of a file. */
const LANGUAGES: Partial<Record<string, Language>> = {
  js: jsxLanguage,
  jsx: jsxLanguage,
  ts: typescriptLanguage,
  tsx: tsxLanguage,
  html: htmlLanguage,
  css: cssLanguage,
  scss: cssLanguage,
  json: StreamLanguage.define(json),
  py: StreamLanguage.define(python),
  java: StreamLanguage.define(java),
  c: StreamLanguage.define(c),
  cpp: StreamLanguage.define(cpp),
  cs: StreamLanguage.define(csharp),
  kotlin: StreamLanguage.define(kotlin),
  go: StreamLanguage.define(go),
  rs: StreamLanguage.define(rust),
  rb: StreamLanguage.define(ruby),
  swift: StreamLanguage.define(swift),
  sh: StreamLanguage.define(shell),
  sql: StreamLanguage.define(standardSQL),
  r: StreamLanguage.define(r),
  yaml: StreamLanguage.define(yaml),
  yml: StreamLanguage.define(yaml),
  svg: StreamLanguage.define(xml),
  xml: StreamLanguage.define(xml),
}

/** The colors of a language; any other shows as plain text. */
export const languageOf = (extension: string) => LANGUAGES[extension] ?? []
