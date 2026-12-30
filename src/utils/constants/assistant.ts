// Mirrors assistant/constants.py on the backend.

export enum AssistantRole {
  USER = 'user',
  ASSISTANT = 'assistant',
}

export enum AssistantMessageStatus {
  STREAMING = 'streaming',
  COMPLETED = 'completed',
  STOPPED = 'stopped',
  FAILED = 'failed',
}

/** A tool call's state. A refused call is cancelled: it never ran. */
export enum AssistantStepStatus {
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export const START_PAGE_TOUR_TOOL = 'start_page_tour'
export const OFFER_NEXT_STEPS_TOOL = 'offer_next_steps'

export enum ProposalStatus {
  PENDING = 'pending',
  PARTIALLY_APPLIED = 'partially_applied',
  APPLIED = 'applied',
  DISCARDED = 'discarded',
}

export enum ProposalActionStatus {
  PENDING = 'pending',
  APPLIED = 'applied',
}

export enum ProposalActionType {
  ADD_TO_FOLDER = 'add_to_folder',
  REMOVE_FROM_FOLDER = 'remove_from_folder',
  ADD_TAG = 'add_tag',
  REMOVE_TAG = 'remove_tag',
  DELETE_FILES = 'delete_files',
  CREATE_PROJECT = 'create_project',
  ADD_TO_PROJECT = 'add_to_project',
  REMOVE_FROM_PROJECT = 'remove_from_project',
  DELETE_PROJECT = 'delete_project',
  DELETE_CONVERSATIONS = 'delete_conversations',
  ADD_GRAPH_TO_CHATS = 'add_graph_to_chats',
  REMOVE_GRAPH_FROM_CHATS = 'remove_graph_from_chats',
  SEARCH_FILES_IN_CHATS = 'search_files_in_chats',
  REPROCESS_FILES = 'reprocess_files',
  CREATE_AGENT = 'create_agent',
  RUN_ACTION = 'run_action',
}

/** What running an action does to the user (matches the backend). */
export enum ActionEffect {
  ADDS = 'adds',
  CHANGES = 'changes',
  SPENDS = 'spends',
  SHARES = 'shares',
}

/** What the user can do to a proposal; each is its own endpoint. */
export enum ProposalCommand {
  APPLY = 'apply',
  UNDO = 'undo',
  DISCARD = 'discard',
  RESTORE = 'restore',
}

/** The others only move the card. */
export const changesData = (command: ProposalCommand) =>
  command === ProposalCommand.APPLY || command === ProposalCommand.UNDO

/** What an agent Ask DARE proposes can have on besides web search. */
export enum AgentTool {
  WEB_FETCH = 'web_fetch_enabled',
  CODE_SANDBOX = 'code_sandbox_enabled',
  ARTIFACTS = 'artifacts_enabled',
}

/** Why Ask DARE offers a model for an agent (matches the backend roles). */
export enum AgentModelRole {
  QUALITY = 'quality',
  BALANCED = 'balanced',
  BUDGET = 'budget',
}
