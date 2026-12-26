import { baseRequest } from '@/utils/requests'
import { METHOD } from '@/utils/constants/requests'
import { ProposalCommand } from '@/utils/constants/assistant'
import { z } from 'zod'
import { ChannelKind, type Channel } from '@/redux/types/channel'
import {
  AssistantChatSchema,
  AssistantProposalSchema,
  AssistantThreadSchema,
  type AssistantChat,
  type AssistantProposal,
  type AssistantThread,
} from '@/schemas/assistantSocket'

/** Where each channel's thread is read; a project's is made on the first visit. */
const threadUrl = (channel: Channel) => {
  switch (channel.kind) {
    case ChannelKind.TODAY:
      return 'api/assistant/today/'
    case ChannelKind.PROJECT:
      return `api/assistant/projects/${channel.id}/`
    case ChannelKind.CHAT:
      return channel.id === null
        ? 'api/assistant/chats/'
        : `api/assistant/threads/${channel.id}/`
  }
}

export const openChannelAPI = async (
  channel: Channel
): Promise<AssistantThread> => {
  const isNewChat = channel.kind === ChannelKind.CHAT && channel.id === null
  return AssistantThreadSchema.parse(
    await baseRequest<unknown>({
      url: threadUrl(channel),
      method: isNewChat ? METHOD.POST : METHOD.GET,
    })
  )
}

export const getAssistantChatsAPI = async (): Promise<AssistantChat[]> =>
  z.array(AssistantChatSchema).parse(
    await baseRequest<unknown>({
      url: 'api/assistant/chats/',
      method: METHOD.GET,
    })
  )

export const runProposalCommandAPI = async (
  proposalId: number,
  command: ProposalCommand,
  actionIds?: string[],
  modelChoices?: Record<string, string>
): Promise<AssistantProposal> =>
  AssistantProposalSchema.parse(
    await baseRequest<unknown>({
      url: `api/assistant/proposals/${proposalId}/${command}/`,
      method: METHOD.POST,
      data: {
        ...(actionIds && { actionIds }),
        ...(modelChoices && { modelChoices }),
      },
    })
  )
