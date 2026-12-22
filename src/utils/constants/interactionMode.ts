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
      'You guide each step. One tool step per reply, then you decide what is next.',
  },
  {
    value: InteractionMode.AUGMENTED,
    label: 'Augmented',
    description:
      'The AI prepares the work and asks before a connected service changes anything.',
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

/** The user's answer to a tool call that waits for them. */
export enum ToolApprovalDecision {
  APPROVE = 'approve',
  APPROVE_IN_CHAT = 'approve_in_chat',
  SKIP = 'skip',
}
