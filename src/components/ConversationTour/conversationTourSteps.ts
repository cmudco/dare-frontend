import type { LucideIcon } from 'lucide-react'
import {
  Compass,
  History,
  Plus,
  Cpu,
  Paperclip,
  BookOpen,
  MessageSquare,
  Server,
  Shapes,
  Settings2,
  ShieldCheck,
} from 'lucide-react'

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center'

export interface ConversationTourStep {
  id: string
  target: string | null
  title: string
  description: string
  icon: LucideIcon
  placement: TooltipPlacement
}

export interface TargetRect {
  x: number
  y: number
  width: number
  height: number
}

// Base steps always shown (no feature flags)
const BASE_STEPS: ConversationTourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'Welcome to DARE Chat',
    description:
      "Let's take a quick tour of the conversation interface to get you up to speed.",
    icon: Compass,
    placement: 'center',
  },
  {
    id: 'conversation-history',
    target: '[data-tour="conversation-history"]',
    title: 'Conversation History',
    description:
      'All your past conversations live here. Search through them or switch between chats instantly.',
    icon: History,
    placement: 'right',
  },
  {
    id: 'new-conversation',
    target: '[data-tour="new-conversation"]',
    title: 'Start a New Chat',
    description:
      'Tap here to start a fresh conversation. Everything you write is automatically saved.',
    icon: Plus,
    placement: 'right',
  },
  // Model picker first — required before any message can be sent
  {
    id: 'model-picker',
    target: '[data-tour="model-picker"]',
    title: 'Choose Your AI Model',
    description:
      'Pick from GPT, Claude, Gemini, and more. Different models excel at different tasks — code, reasoning, creativity.',
    icon: Cpu,
    placement: 'top',
  },
  {
    id: 'interaction-mode',
    target: '[data-tour="interaction-mode"]',
    title: 'Choose How Much the AI Does',
    description:
      'Manual does one action per reply and asks before it uses the web or runs code. Augmented asks before it uses a connected service, and Automated carries the task through.',
    icon: ShieldCheck,
    placement: 'top',
  },
  // Remaining toolbar steps left-to-right
  {
    id: 'file-select',
    target: '[data-tour="file-select"]',
    title: 'Attach Files & Folders',
    description:
      'Upload PDFs, documents, and entire folders. The AI reads and references them when answering your questions.',
    icon: Paperclip,
    placement: 'top',
  },
  {
    id: 'prompt-set',
    target: '[data-tour="prompt-set"]',
    title: 'Prompt Templates & Agents',
    description:
      'Instantly apply saved prompt templates or activate AI agents for specialized tasks — no retyping needed.',
    icon: BookOpen,
    placement: 'top',
  },
  {
    id: 'reference-select',
    target: '[data-tour="reference-select"]',
    title: 'Reference Past Conversations',
    description:
      'Pull in summaries or full context from previous chats so the AI can build on your prior work.',
    icon: MessageSquare,
    placement: 'top',
  },
]

const MCP_STEP: ConversationTourStep = {
  id: 'mcp-servers',
  target: '[data-tour="mcp-servers"]',
  title: 'MCP Server Integrations',
  description:
    'Connect external tools and data sources via Model Context Protocol servers — extend AI capabilities beyond the chat.',
  icon: Server,
  placement: 'top',
}

const MAKE_STEP: ConversationTourStep = {
  id: 'make-menu',
  target: '[data-tour="make-menu"]',
  title: 'Make',
  description:
    'Pick what the next message makes: a visual in the reply, a page beside the chat, slides or a Word document. Pick nothing and DARE decides.',
  icon: Shapes,
  placement: 'top',
}

function getFeatureSteps(
  enableMcp: boolean,
  enableArtifacts: boolean
): ConversationTourStep[] {
  return [
    ...(enableMcp ? [MCP_STEP] : []),
    ...(enableArtifacts ? [MAKE_STEP] : []),
  ]
}

// Last step — always shown
const CONFIG_STEP: ConversationTourStep = {
  id: 'model-config',
  target: '[data-tour="model-config"]',
  title: 'Configure AI Settings',
  description:
    'Fine-tune temperature, max tokens, history depth, web search, and more. Settings are saved per conversation.',
  icon: Settings2,
  placement: 'top',
}

export function buildConversationTourSteps(
  enableMcp: boolean,
  enableArtifacts: boolean
): ConversationTourStep[] {
  return [
    ...BASE_STEPS,
    ...getFeatureSteps(enableMcp, enableArtifacts),
    CONFIG_STEP,
  ]
}
