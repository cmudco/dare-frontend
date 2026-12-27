/** Languages whose files do not end in the language's name. */
const EXTENSIONS: Record<string, string> = {
  python: 'py',
  javascript: 'js',
  typescript: 'ts',
  csharp: 'cs',
  rust: 'rs',
  ruby: 'rb',
  bash: 'sh',
  shell: 'sh',
  text: 'txt',
}

/** How a file of this language ends, such as `py` for Python. */
export const extensionFor = (language: string | null) => {
  const name = language ?? 'text'
  return EXTENSIONS[name] ?? name
}

export const isTypeScript = (language: string | null) =>
  ['tsx', 'ts', 'typescript'].includes(language ?? '')
