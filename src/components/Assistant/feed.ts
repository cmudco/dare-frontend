import { isToday, isYesterday } from 'date-fns'
import { WHAT_HAPPENED } from '@/constants/assistant'
import type { Notification } from '@/redux/types/notification'
import type { AssistantMessage } from '@/schemas/assistantSocket'
import { AssistantRole } from '@/utils/constants/assistant'
import { formatShortDate } from '@/utils/dateUtils'

export type FeedEntry = { key: string; at: string } & (
  | { kind: 'news'; news: Notification }
  | { kind: 'message'; message: AssistantMessage }
  /** What Ask DARE found out about something that stopped, on one card. */
  | {
      kind: 'finding'
      question: AssistantMessage
      answer: AssistantMessage | undefined
    }
)

const isFinding = ({ news, content }: AssistantMessage) =>
  news !== null && content === WHAT_HAPPENED

const messageEntries = (messages: AssistantMessage[]) => {
  const entries: FeedEntry[] = []
  messages.forEach((message, index) => {
    const at = message.createdAt
    const key = `message-${message.id}`
    if (isFinding(message)) {
      const next = messages[index + 1]
      const answer = next?.role === AssistantRole.ASSISTANT ? next : undefined
      entries.push({ kind: 'finding', key, at, question: message, answer })
      return
    }
    const asked = messages[index - 1]
    const isOnCard =
      message.role === AssistantRole.ASSISTANT && asked && isFinding(asked)
    if (!isOnCard) entries.push({ kind: 'message', key, at, message })
  })
  return entries
}

/** A channel in the order things happened. News that was asked about shows with its
 * question and not a second time, unless there is more to say since. */
export const buildFeed = (
  news: Notification[],
  messages: AssistantMessage[]
): FeedEntry[] => {
  const told = news
    .filter(
      ({ id, createdAt }) =>
        !messages.some(
          (message) =>
            message.news?.id === id &&
            Date.parse(message.createdAt) >= Date.parse(createdAt)
        )
    )
    .map(
      (item): FeedEntry => ({
        kind: 'news',
        key: `news-${item.id}`,
        at: item.createdAt,
        news: item,
      })
    )
  return [...told, ...messageEntries(messages)].sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at)
  )
}

export const dayOf = (at: string) => {
  if (isToday(at)) return 'Today'
  if (isYesterday(at)) return 'Yesterday'
  return formatShortDate(at)
}
