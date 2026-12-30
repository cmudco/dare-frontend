/** What the tools that a model calls have answered. */

/** The answer of one of DARE's own tools, as the backend keeps it. */
export interface DareToolResult {
  success: boolean
  error?: string
  // Only calls in older chats have these.
  chartConfig?: { title: string }
  docConfig?: { title: string; blocks: unknown[] }
  pptConfig?: { title: string; slides: unknown[] }
  mermaidCode?: string
}

// ─────────────────────────────────────────────────────────────
// MCP Tool Result
// ─────────────────────────────────────────────────────────────

/**
 * Content item from MCP tool response
 */
export interface McpToolContent {
  type: string
  text?: string
}

/**
 * Result from MCP tool execution (external tools like Slack, GitHub)
 *
 * MCP tools return content arrays with text/image responses.
 * Used when tool call origin is MCP.
 */
export interface McpToolResult {
  content?: McpToolContent[]
  isError?: boolean
}

// ─────────────────────────────────────────────────────────────
// Provider-Native Tool Result
// ─────────────────────────────────────────────────────────────

/**
 * Result from provider-native server tools, such as Anthropic web_fetch or
 * Gemini url_context.
 * Used when tool call origin is provider-native.
 */
export interface ProviderToolResult {
  type?: string
  url?: string
  title?: string
  retrievedAt?: string
  errorCode?: string
  resultContentType?: string
  contentType?: string
  retrievalStatus?: string
  sourceType?: string
  mediaType?: string
  contentSize?: number
  contentPreview?: string
  truncated?: boolean
  /** Code sandbox runs: the executed Python and its printed output. */
  code?: string
  logs?: string
}
