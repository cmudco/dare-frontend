/**
 * Zod schemas for the platform assistant: REST thread payload and the
 * `assistant` socket event (one event, discriminated by `type`).
 */

import { z } from 'zod'
import {
  ActionEffect,
  AgentModelRole,
  AssistantMessageStatus,
  AssistantRole,
  AssistantStepStatus,
  ProposalActionStatus,
  ProposalActionType,
  ProposalStatus,
} from '@/utils/constants/assistant'
import { ToolArgumentsSchema } from './toolCalls'

const EndedStepStatusSchema = z.enum([
  AssistantStepStatus.COMPLETED,
  AssistantStepStatus.FAILED,
  AssistantStepStatus.CANCELLED,
])

export const ProposalActionSchema = z.object({
  id: z.string(),
  type: z.enum(ProposalActionType),
  name: z.string(),
  isNew: z.boolean(),
  description: z.string(),
  files: z.array(z.object({ id: z.number(), name: z.string() })),
  conversations: z.array(z.object({ id: z.string(), title: z.string() })),
  /** create_agent only: the models offered; the user picks one on apply. */
  agent: z
    .object({
      /** One of the user's prompts Ask DARE found for the task, if any. */
      prompt: z
        .object({ id: z.number(), title: z.string(), why: z.string() })
        .nullable(),
      options: z.array(
        z.object({
          modelRef: z.string(),
          modelName: z.string(),
          role: z.enum(AgentModelRole).nullable(),
          /** Why this model suits the user's task, in Ask DARE's words. */
          why: z.string(),
          inputUsdPerMillionTokens: z.string().nullable(),
          outputUsdPerMillionTokens: z.string().nullable(),
        })
      ),
      enableWebSearch: z.boolean(),
      webSearchWhy: z.string(),
      selectedModelRef: z.string().nullable(),
    })
    .nullable(),
  /** set_max_tokens only. */
  maxTokens: z.number().nullable(),
  /** False for a change that is applied for good. */
  canUndo: z.boolean(),
  /** run_action only: one call to DARE's own API. */
  run: z
    .object({
      area: z.string(),
      effect: z.enum(ActionEffect),
      button: z.string(),
      details: z.array(z.object({ label: z.string(), value: z.string() })),
      priceUsd: z.number().nullable(),
      /** What it changes is published or shared. */
      seenByOthers: z.boolean(),
      /** Waits in the message box of the chat the action opens. */
      question: z.string(),
      /** Pressing the button also opens the page. */
      goesThere: z.boolean(),
      /** Where to see the result; empty until it ran. */
      page: z.string(),
    })
    .nullable(),
  status: z.enum(ProposalActionStatus),
  notes: z.array(z.string()),
})

export const AssistantProposalSchema = z.object({
  id: z.number(),
  status: z.enum(ProposalStatus),
  summary: z.string(),
  actions: z.array(ProposalActionSchema),
})

export const AssistantMessageSchema = z.object({
  id: z.number(),
  threadId: z.number(),
  /** The news a question is about. */
  news: z.object({ id: z.number(), title: z.string() }).nullable(),
  /** Where the user was when they asked. */
  pagePath: z.string().optional(),
  role: z.enum(AssistantRole),
  content: z.string(),
  status: z.enum(AssistantMessageStatus),
  toolCalls: z.array(
    z.object({
      name: z.string(),
      status: EndedStepStatusSchema,
      arguments: ToolArgumentsSchema,
      round: z.number(),
    })
  ),
  proposals: z.array(AssistantProposalSchema),
  createdAt: z.string(),
})

/** What the model passed to offer_next_steps, once the backend has checked it. */
export const NextStepsSchema = z.object({
  steps: z.array(z.object({ request: z.string(), outcome: z.string() })),
})

export type NextStep = z.infer<typeof NextStepsSchema>['steps'][number]

export const AssistantUsageSchema = z.object({
  usedToday: z.number(),
  dailyLimit: z.number(),
})

export const AssistantThreadSchema = z.object({
  id: z.number(),
  messages: z.array(AssistantMessageSchema),
  usage: AssistantUsageSchema,
})

/** A chat the user started, or a project channel they have used. */
export const AssistantChatSchema = z.object({
  id: z.number(),
  projectId: z.number().nullable(),
  title: z.string().nullable(),
  lastMessageAt: z.string(),
})

export type AssistantChat = z.infer<typeof AssistantChatSchema>

export const AssistantEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('assistant_turn_started'),
    question: AssistantMessageSchema,
    reply: AssistantMessageSchema,
  }),
  z.object({
    type: z.literal('assistant_stream'),
    messageId: z.number(),
    content: z.string(),
  }),
  z.object({
    type: z.literal('tool_call_pending'),
    toolCallId: z.string(),
    toolName: z.string(),
  }),
  z.object({
    type: z.literal('tool_call_executing'),
    toolCallId: z.string(),
    toolName: z.string(),
    arguments: ToolArgumentsSchema,
  }),
  z.object({
    type: z.literal('tool_call_result'),
    toolCallId: z.string(),
    toolName: z.string(),
    status: EndedStepStatusSchema,
  }),
  z.object({
    type: z.literal('assistant_message'),
    message: AssistantMessageSchema,
  }),
  z.object({
    type: z.literal('assistant_error'),
    code: z.string(),
    message: z.string(),
  }),
])

export type AssistantMessage = z.infer<typeof AssistantMessageSchema>
export type AssistantUsage = z.infer<typeof AssistantUsageSchema>
export type AssistantThread = z.infer<typeof AssistantThreadSchema>
export type AssistantEvent = z.infer<typeof AssistantEventSchema>
export type AssistantToolCall = AssistantMessage['toolCalls'][number]
export type AssistantProposal = z.infer<typeof AssistantProposalSchema>
export type ProposalAction = z.infer<typeof ProposalActionSchema>
export type ActionRun = NonNullable<ProposalAction['run']>
export type ProposedAgent = NonNullable<ProposalAction['agent']>
