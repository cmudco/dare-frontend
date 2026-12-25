/** How much the AI may do on its own. Mirrors the backend's InteractionMode. */
export enum InteractionMode {
  MANUAL = 'manual',
  AUGMENTED = 'augmented',
  AUTOMATED = 'automated',
}

interface InteractionModeOption {
  value: InteractionMode
  label: string
  description: string
}

export const INTERACTION_MODE_OPTIONS: InteractionModeOption[] = [
  {
    value: InteractionMode.MANUAL,
    label: 'Manual',
    description:
      'One action per reply, so you can check it and steer the next. Web search, web fetch and code start off.',
  },
  {
    value: InteractionMode.AUGMENTED,
    label: 'Augmented',
    description:
      'The AI prepares the work and asks before it uses a connected service.',
  },
  {
    value: InteractionMode.AUTOMATED,
    label: 'Automated',
    description:
      'The AI carries the task through without asking, using only the tools you turned on.',
  },
]

export const INTERACTION_MODE_LABELS = Object.fromEntries(
  INTERACTION_MODE_OPTIONS.map(({ value, label }) => [value, label])
) as Record<InteractionMode, string>

/** What a model's provider runs without asking. Mirrors the backend's ProviderTool. */
export enum ProviderTool {
  WEB_SEARCH = 'web_search',
  WEB_FETCH = 'web_fetch',
  CODE_SANDBOX = 'code_sandbox',
}

/** The chat setting that turns each one on outside Manual mode. */
export const PROVIDER_TOOL_SETTINGS = {
  [ProviderTool.WEB_SEARCH]: 'webSearchEnabled',
  [ProviderTool.WEB_FETCH]: 'webFetchEnabled',
  [ProviderTool.CODE_SANDBOX]: 'codeSandboxEnabled',
} as const satisfies Record<ProviderTool, string>

export const PROVIDER_TOOL_COPY: Record<
  ProviderTool,
  { label: string; hint: string; without: string }
> = {
  [ProviderTool.WEB_SEARCH]: {
    label: 'Web Search',
    hint: 'Look things up online',
    without: 'Without it, the answer uses only what the model already knows.',
  },
  [ProviderTool.WEB_FETCH]: {
    label: 'Web Fetch',
    hint: 'Open the links you paste',
    without: "Without it, the model can't open links.",
  },
  [ProviderTool.CODE_SANDBOX]: {
    label: 'Code sandbox',
    hint: 'Run Python on your files',
    without: "Without it, the model can't run code.",
  },
}

/** What a finished reply offers next. Mirrors the backend's NextActionKind. */
export enum NextActionKind {
  NEXT_STEP = 'next_step',
  CARRY_ON = 'carry_on',
  TURN_ON = 'turn_on',
}

/** The user's answer to a tool call that waits for them. */
export enum ToolApprovalDecision {
  APPROVE = 'approve',
  APPROVE_IN_CHAT = 'approve_in_chat',
  SKIP = 'skip',
}
