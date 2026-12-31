/**
 * Tool-loop socket event payloads
 *
 * These mirror the backend's unified tool-calling events, delivered as
 * socket.io 'message' payloads and dispatched as `socket/<type>` actions
 * by the socket middleware. All keys are camelCase (BE auto-converts),
 * `round` is 1-based.
 */

import { ToolCallOrigin, ToolCallStatus } from '@/utils/constants/toolCalls'
import type { ProviderTool } from '@/utils/constants/interactionMode'
import type { ContextTrace, Deliberation } from '@/redux/types/conversation'
import type { ToolArguments } from '@/schemas/toolCalls'
import type {
  DareToolResult,
  McpToolResult,
  ProviderToolResult,
} from '@/redux/types/toolResults'

/**
 * Correlation keys identifying the host turn. Chat events carry `messageId`;
 * workflow step events carry `workflowRunId`/`nodeId`/`runStepId`. The rest
 * of the payload is byte-identical across both surfaces.
 */
export interface ToolEventCorrelation {
  messageId?: number | string
  workflowRunId?: number
  nodeId?: string
  runStepId?: number
}

/**
 * `tool_call_pending` — the model started writing a tool call.
 */
export interface ToolCallPendingEvent extends ToolEventCorrelation {
  toolCallId: string
  toolName: string
  serverSlug: string
  origin: ToolCallOrigin
  round: number
  status: ToolCallStatus.PENDING
}

/**
 * `tool_call_args_progress` — throttled (~400ms) progress while the model
 * streams the tool-call arguments. Only carries the character count.
 */
export interface ToolCallArgsProgressEvent extends ToolEventCorrelation {
  toolCallId: string
  argsChars: number
}

/**
 * `tool_call_awaiting_approval` — the call is ready and waits for the user.
 */
export interface ToolCallAwaitingApprovalEvent extends ToolEventCorrelation {
  toolCallId: string
  toolName: string
  serverSlug: string
  origin: ToolCallOrigin
  round: number
  status: ToolCallStatus.AWAITING_APPROVAL
  arguments: ToolArguments
}

/**
 * `tool_approvals_answered` — the user answered waiting calls, in this tab or
 * another one, with the chat's tool permissions as they now stand.
 */
export interface ToolApprovalsAnsweredEvent {
  messageId: number
  calls: {
    id: string
    status: ToolCallStatus.PENDING | ToolCallStatus.CANCELLED
    arguments: ToolArguments
  }[]
  approvedTools: string[]
  manualTools: ProviderTool[]
}

/**
 * `tool_call_executing` — arguments are complete and the tool is running.
 */
export interface ToolCallExecutingEvent extends ToolEventCorrelation {
  toolCallId: string
  toolName: string
  serverSlug: string
  origin: ToolCallOrigin
  round: number
  status: ToolCallStatus.EXECUTING
  arguments: ToolArguments
}

/**
 * `tool_call_result` — the tool finished. Exactly one of
 * dareResult / mcpResult / providerResult is set, keyed by `origin`.
 */
export interface ToolCallResultEvent extends ToolEventCorrelation {
  toolCallId: string
  toolName: string
  serverSlug: string
  origin: ToolCallOrigin
  round: number
  status:
    | ToolCallStatus.COMPLETED
    | ToolCallStatus.FAILED
    | ToolCallStatus.CANCELLED
  error?: string
  dareResult?: DareToolResult
  mcpResult?: McpToolResult
  providerResult?: ProviderToolResult
}

/**
 * `tool_rounds_capped` — the tool loop hit its round cap.
 */
export interface ToolRoundsCappedEvent extends ToolEventCorrelation {
  round: number
}

/**
 * `context_trace` — the turn's context assembly finished (sent once,
 * after preparation and before the first model round).
 */
export interface ContextTraceEvent extends ToolEventCorrelation {
  trace: ContextTrace
}

/**
 * `deliberation` — a snapshot of the multi-model deliberation behind a turn.
 * Sent whenever any participant's status or text changes; the latest
 * snapshot wins.
 */
export interface DeliberationEvent extends ToolEventCorrelation {
  deliberation: Deliberation
}
