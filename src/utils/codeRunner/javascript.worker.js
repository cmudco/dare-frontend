// Loaded as text and run in an origin of its own (useCodeRunner.ts), so it can't
// import from DARE. It takes a RunRequest and answers with RunnerEvents (protocol.ts).
const format = (value) => {
  if (typeof value === 'string') return value
  if (value instanceof Error) return value.stack ?? value.message
  try {
    return JSON.stringify(value, null, 2) ?? String(value)
  } catch {
    return String(value)
  }
}

self.onmessage = async ({ data: { runId, code, stdin } }) => {
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  const write =
    (stream) =>
    (...args) =>
      self.postMessage({
        type: 'stream',
        runId,
        stream,
        text: `${args.map(format).join(' ')}\n`,
      })

  const inputLines = stdin.length ? stdin.split('\n') : []
  self.console = {
    ...console,
    log: write('stdout'),
    info: write('stdout'),
    debug: write('stdout'),
    table: write('stdout'),
    warn: write('stderr'),
    error: write('stderr'),
  }
  self.prompt = (message = '') => {
    const line = inputLines.shift() ?? null
    self.postMessage({
      type: 'stream',
      runId,
      stream: 'stdout',
      text: `${message}${line ?? ''}\n`,
    })
    return line
  }

  try {
    // Async wrapper so snippets can use top-level await.
    const program = new Function(`return (async () => {\n${code}\n})()`)
    await program()
    self.postMessage({
      type: 'done',
      runId,
      durationMs: elapsed(),
      figures: [],
    })
  } catch (error) {
    self.postMessage({
      type: 'failed',
      runId,
      durationMs: elapsed(),
      error: format(error),
    })
  }
}
