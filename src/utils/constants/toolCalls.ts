/** Constants of the tool calls a model makes. */

/**
 * Tool call execution status
 */
export enum ToolCallStatus {
  PENDING = 'pending',
  AWAITING_APPROVAL = 'awaiting_confirmation',
  EXECUTING = 'executing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

/** Message-level state for a bounded multi-round tool loop. */
export enum ToolLoopState {
  ACTIVE = 'active',
  CAPPED = 'capped',
  INTERRUPTED = 'interrupted',
}

/** Provider-native tool name for a run in the OpenAI or Claude code sandbox. */
export const CODE_SANDBOX_TOOL = 'code_sandbox'

/**
 * Tool call execution origin.
 */
export enum ToolCallOrigin {
  DARE = 'dare',
  MCP = 'mcp',
  PROVIDER = 'provider',
}
