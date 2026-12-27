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
  mermaid: 'mmd',
  text: 'txt',
}

/** How a file of this language ends, such as `py` for Python. */
export const extensionFor = (language: string | null) => {
  const name = language ?? 'text'
  return EXTENSIONS[name] ?? name
}
