import { SenderType } from '@/utils/constants/conversation'

export interface SocketMessage {
  type: string
  [key: string]: unknown
}

/** The completed AI reply; the backend sends it only after the turn is billed. */
export const isFinalAiMessage = (data: SocketMessage): boolean =>
  data.type === 'message' &&
  data.streaming === false &&
  data.senderType !== SenderType.PLAYER
