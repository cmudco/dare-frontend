/**
 * Socket.IO Redux Middleware
 *
 * Industry best-practice implementation for Socket.IO + Redux integration.
 *
 * Architecture:
 * - Socket.IO connection lives in middleware (not in store)
 * - Actions with specific types trigger socket operations
 * - Incoming socket events dispatch Redux actions
 *
 * Usage:
 *   1. Add socketMiddleware to Redux store
 *   2. Dispatch socket actions (SOCKET_CONNECT, SOCKET_SEND_MESSAGE, etc.)
 *   3. Listen for incoming actions in reducers
 */

import type { Middleware, ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'

// Internal action type for middleware
interface SocketActionWithPayload {
  type: string
  payload?: Record<string, unknown>
}
import type { ToolApprovalDecision } from '@/utils/constants/interactionMode'
import { io, Socket } from 'socket.io-client'
import { config } from '@/config/environment'
import { socketAuth } from '@/utils/authTokens'
import { SOCKET_RECONNECT_POLICY } from '@/config/socket'
import { debugLog } from '@/utils/debugLogger'
import { getWallets } from '@/redux/asyncThunks/billing'
import { fetchConversationMessages } from '@/redux/asyncThunks/conversation'
import {
  fetchNotifications,
  receiveNotification,
} from '@/redux/asyncThunks/notification'
import type { RootState } from '@/redux/store'
import { NotificationSchema } from '@/schemas/notification'
import {
  captureSocketFailure,
  captureSocketStillDown,
  closeCodeOf,
  recordSocketLifecycle,
} from '@/utils/socketObservability'
import { isFinalAiMessage, type SocketMessage } from '@/utils/socketMessage'
import { reconnectOnWake } from '@/utils/socketWake'

// ════════════════════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════════════════════

// Socket.IO event types from backend
export interface ServerToClientEvents {
  message: (data: SocketMessage) => void
  notification: (data: unknown) => void
  connect: () => void
  disconnect: (reason: string) => void
  connect_error: (error: Error) => void
}

// Socket.IO event types to backend
export interface ClientToServerEvents {
  subscribe_conversation: (
    data: { conversationId: string; platform?: string },
    callback: (response: SocketResponse) => void
  ) => void
  unsubscribe_conversation: (
    data: { conversationId: string },
    callback: (response: SocketResponse) => void
  ) => void
  send_message: (
    data: Record<string, unknown>,
    callback: (response: SocketResponse) => void
  ) => void
  send_voice_message: (
    data: {
      conversationId: string
      audio: string
      audioFormat: string
      language: string
    },
    callback: (response: SocketResponse) => void
  ) => void
  edit_message: (
    data: Record<string, unknown>,
    callback: (response: SocketResponse) => void
  ) => void
  regenerate_response: (
    data: Record<string, unknown>,
    callback: (response: SocketResponse) => void
  ) => void
  continue_artifact: (
    data: { conversationId: string; artifactId: number },
    callback: (response: SocketResponse) => void
  ) => void
  pause_artifact: (
    data: { conversationId: string; artifactId: number },
    callback: (response: SocketResponse) => void
  ) => void
  stop_generation: (
    data: { conversationId: string; messageId?: string },
    callback: (response: SocketResponse) => void
  ) => void
  respond_tool_approval: (
    data: ToolApprovalPayload,
    callback: (response: SocketResponse) => void
  ) => void
}

export interface ToolApprovalPayload {
  conversationId: string
  messageId: number
  answers: ToolCallAnswer[]
}

export interface ToolCallAnswer {
  toolCallId: string
  decision: ToolApprovalDecision
  /** The whole set of arguments, when the user changed any. */
  arguments?: Record<string, unknown>
}

export interface SocketResponse {
  success: boolean
  error?: string
  conversationId?: string
}

// ════════════════════════════════════════════════════════════════════════════
// ACTION TYPES
// ════════════════════════════════════════════════════════════════════════════

export const SOCKET_CONNECT = 'socket/connect'
export const SOCKET_DISCONNECT = 'socket/disconnect'
export const SOCKET_SUBSCRIBE = 'socket/subscribe'
export const SOCKET_UNSUBSCRIBE = 'socket/unsubscribe'
export const SOCKET_SEND_MESSAGE = 'socket/sendMessage'
export const SOCKET_SEND_VOICE_MESSAGE = 'socket/sendVoiceMessage'
export const SOCKET_EDIT_MESSAGE = 'socket/editMessage'
export const SOCKET_REGENERATE = 'socket/regenerate'
export const SOCKET_CONTINUE_ARTIFACT = 'socket/continueArtifact'
export const SOCKET_PAUSE_ARTIFACT = 'socket/pauseArtifact'
export const SOCKET_STOP_GENERATION = 'socket/stopGeneration'
export const SOCKET_RESPOND_TOOL_APPROVAL = 'socket/respondToolApproval'

// Commands that start a reply, and the server event each one is sent as.
const TURN_EVENTS: Record<
  string,
  'send_message' | 'edit_message' | 'regenerate_response'
> = {
  [SOCKET_SEND_MESSAGE]: 'send_message',
  [SOCKET_EDIT_MESSAGE]: 'edit_message',
  [SOCKET_REGENERATE]: 'regenerate_response',
}

const ACK_TIMEOUT_MS = 5000
export type SocketFailure = string | null

// ════════════════════════════════════════════════════════════════════════════
// ACTION CREATORS
// ════════════════════════════════════════════════════════════════════════════

export const socketConnect = () => ({
  type: SOCKET_CONNECT as typeof SOCKET_CONNECT,
})

export const socketDisconnect = () => ({
  type: SOCKET_DISCONNECT as typeof SOCKET_DISCONNECT,
})

export const socketSubscribe = (conversationId: string, platform = 'DARE') => ({
  type: SOCKET_SUBSCRIBE as typeof SOCKET_SUBSCRIBE,
  payload: { conversationId, platform },
})

export const socketUnsubscribe = (conversationId: string) => ({
  type: SOCKET_UNSUBSCRIBE as typeof SOCKET_UNSUBSCRIBE,
  payload: { conversationId },
})

export const socketSendMessage = (
  conversationId: string,
  payload: Record<string, unknown>
) => ({
  type: SOCKET_SEND_MESSAGE as typeof SOCKET_SEND_MESSAGE,
  payload: { conversationId, ...payload },
})

export const socketEditMessage = (
  conversationId: string,
  messageId: string,
  payload: Record<string, unknown>
) => ({
  type: SOCKET_EDIT_MESSAGE as typeof SOCKET_EDIT_MESSAGE,
  payload: { conversationId, message_id: messageId, ...payload },
})

export const socketRegenerate = (
  conversationId: string,
  messageId: string,
  options: Record<string, unknown>
) => ({
  type: SOCKET_REGENERATE as typeof SOCKET_REGENERATE,
  payload: { conversationId, message_id: messageId, ...options },
})

export const socketContinueArtifact = (
  conversationId: string,
  artifactId: number
) => ({
  type: SOCKET_CONTINUE_ARTIFACT as typeof SOCKET_CONTINUE_ARTIFACT,
  payload: { conversationId, artifactId },
})

export const socketPauseArtifact = (
  conversationId: string,
  artifactId: number
) => ({
  type: SOCKET_PAUSE_ARTIFACT as typeof SOCKET_PAUSE_ARTIFACT,
  payload: { conversationId, artifactId },
})

export const socketStopGeneration = (
  conversationId: string,
  messageId?: string
) => ({
  type: SOCKET_STOP_GENERATION as typeof SOCKET_STOP_GENERATION,
  payload: { conversationId, messageId },
})

export const socketRespondToolApproval = (payload: ToolApprovalPayload) => ({
  type: SOCKET_RESPOND_TOOL_APPROVAL as typeof SOCKET_RESPOND_TOOL_APPROVAL,
  payload,
})

export const socketSendVoiceMessage = (
  conversationId: string,
  audioBlob: Blob,
  language?: string
) => ({
  type: SOCKET_SEND_VOICE_MESSAGE as typeof SOCKET_SEND_VOICE_MESSAGE,
  payload: { conversationId, audioBlob, language },
})

// Action type union
export type SocketAction =
  | ReturnType<typeof socketConnect>
  | ReturnType<typeof socketDisconnect>
  | ReturnType<typeof socketSubscribe>
  | ReturnType<typeof socketUnsubscribe>
  | ReturnType<typeof socketSendMessage>
  | ReturnType<typeof socketSendVoiceMessage>
  | ReturnType<typeof socketEditMessage>
  | ReturnType<typeof socketRegenerate>
  | ReturnType<typeof socketContinueArtifact>
  | ReturnType<typeof socketPauseArtifact>
  | ReturnType<typeof socketStopGeneration>
  | ReturnType<typeof socketRespondToolApproval>

// ════════════════════════════════════════════════════════════════════════════
// MIDDLEWARE
// ════════════════════════════════════════════════════════════════════════════

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>

/**
 * Create Socket.IO Redux middleware
 *
 * Handles:
 * - Connection lifecycle
 * - Event subscriptions
 * - Message sending
 * - Dispatching incoming events as Redux actions
 */
export function createSocketMiddleware(): Middleware {
  let socket: TypedSocket | null = null
  let stopReconnectOnWake: (() => void) | null = null
  const subscriptions = new Set<string>()

  return (store) => (next) => (action: unknown) => {
    const typedAction = action as SocketActionWithPayload
    const dispatch = store.dispatch

    switch (typedAction.type) {
      // ─────────────────────────────────────────────────────────────────────
      // Connection
      // ─────────────────────────────────────────────────────────────────────

      case SOCKET_CONNECT: {
        // Already connected or connecting - don't create another socket
        if (socket) {
          debugLog('🔌 Socket already exists, skipping connection')
          return next(typedAction)
        }

        // Build URL with /chat namespace
        const baseUrl = config.apiUrl.replace(/\/api\/?$/, '')
        const socketUrl = `${baseUrl}/chat`

        // Create socket connecting to /chat namespace
        socket = io(socketUrl, {
          path: '/socket.io/',
          auth: socketAuth,
          transports: ['websocket', 'polling'],
          multiplex: false,
          reconnection: true,
          reconnectionDelay: SOCKET_RECONNECT_POLICY.initialDelayMs,
          reconnectionDelayMax: SOCKET_RECONNECT_POLICY.maxDelayMs,
        }) as TypedSocket
        stopReconnectOnWake = reconnectOnWake(socket)

        // Connection events
        socket.on('connect', () => {
          debugLog('🔌 Socket.IO connected')
          recordSocketLifecycle(
            'chat',
            socket?.recovered ? 'reconnected' : 'connected',
            {
              transport: socket?.io.engine?.transport.name,
            }
          )
          dispatch({ type: 'websocket/connected' })
          // From here on news is pushed; this is what came before.
          void (dispatch as ThunkDispatch<unknown, unknown, UnknownAction>)(
            fetchNotifications({ includeRead: true })
          )

          const activeId = (store.getState() as RootState).conversation
            .activeConversation?.conversationId
          subscriptions.forEach((convId) => {
            const subscribe = () =>
              socket?.emit(
                'subscribe_conversation',
                { conversationId: convId },
                () => {}
              )
            if (convId !== activeId) return subscribe()
            // A reply may have finished while offline, and that final event
            // is gone. Reload first; subscribing then re-marks running ones.
            void (dispatch as ThunkDispatch<unknown, unknown, UnknownAction>)(
              fetchConversationMessages(convId)
            ).finally(subscribe)
          })
        })

        socket.on('notification', (data) => {
          const parsed = NotificationSchema.safeParse(data)
          if (parsed.success)
            (dispatch as ThunkDispatch<RootState, unknown, UnknownAction>)(
              receiveNotification(parsed.data)
            )
        })

        socket.on('disconnect', (reason, details) => {
          debugLog('🔌 Socket.IO disconnected:', reason)
          const active = socket?.active ?? false
          recordSocketLifecycle('chat', 'disconnected', {
            reason,
            active,
            closeCode: closeCodeOf(details),
          })
          dispatch({ type: 'websocket/disconnected', payload: { reason } })

          // A server-forced namespace disconnect disables Socket.IO's normal
          // reconnection loop. Restore the connection explicitly; manual app
          // disconnects still stay disconnected.
          if (reason === 'io server disconnect') {
            captureSocketFailure(
              'chat',
              'forced_disconnect',
              new Error('Chat socket was disconnected by the server'),
              { reason, active }
            )
            socket?.connect()
          }
        })

        socket.on('connect_error', (error) => {
          console.error('🔌 Socket.IO error:', error.message)
          const context = {
            active: socket?.active,
            error: error.message,
            transport: socket?.io.engine?.transport.name,
          }
          recordSocketLifecycle('chat', 'connect_error', context)
          // Inactive means the server refused the handshake and no retry follows.
          if (!socket?.active)
            captureSocketFailure('chat', 'connect', error, context)
          dispatch({
            type: 'websocket/error',
            payload: { error: error.message },
          })
        })

        socket.io.on('reconnect_attempt', (attempt) => {
          recordSocketLifecycle('chat', 'reconnect_attempt', {
            attempt,
          })
          captureSocketStillDown('chat', attempt)
        })

        socket.io.on('reconnect_error', (error) => {
          recordSocketLifecycle('chat', 'reconnect_error', {
            error: error.message,
          })
        })

        // Incoming messages → dispatch as actions
        socket.on('message', (data) => {
          dispatch({ type: `socket/${data.type}`, payload: data })
          // Refresh the header balance so it tracks spend without a reload.
          if (isFinalAiMessage(data)) {
            void (dispatch as ThunkDispatch<unknown, unknown, UnknownAction>)(
              getWallets()
            )
          }
        })

        break
      }

      case SOCKET_DISCONNECT: {
        stopReconnectOnWake?.()
        stopReconnectOnWake = null
        if (socket) {
          socket.disconnect()
          socket = null
        }
        subscriptions.clear()
        dispatch({ type: 'websocket/disconnected' })
        break
      }

      // ─────────────────────────────────────────────────────────────────────
      // Subscriptions
      // ─────────────────────────────────────────────────────────────────────

      case SOCKET_SUBSCRIBE: {
        const { conversationId, platform } = typedAction.payload as {
          conversationId: string
          platform?: string
        }

        if (!socket?.connected) {
          console.warn('Cannot subscribe: not connected')
          return next(typedAction)
        }

        subscriptions.add(conversationId)
        socket.emit(
          'subscribe_conversation',
          { conversationId, platform },
          (response) => {
            if (response.success) {
              // Left again before the server had answered.
              if (!subscriptions.has(conversationId)) {
                socket?.emit(
                  'unsubscribe_conversation',
                  { conversationId },
                  () => {}
                )
                return
              }
              dispatch({
                type: 'socket/subscribed',
                payload: { conversationId },
              })
            } else {
              subscriptions.delete(conversationId)
              dispatch({
                type: 'socket/subscribeError',
                payload: { conversationId, error: response.error },
              })
            }
          }
        )
        break
      }

      case SOCKET_UNSUBSCRIBE: {
        const { conversationId } = typedAction.payload as {
          conversationId: string
        }

        // Reconnecting must not join it again.
        subscriptions.delete(conversationId)
        if (!socket?.connected) {
          return next(typedAction)
        }

        socket.emit('unsubscribe_conversation', { conversationId }, () => {
          dispatch({ type: 'socket/unsubscribed', payload: { conversationId } })
        })
        break
      }

      // ─────────────────────────────────────────────────────────────────────
      // Messages
      // ─────────────────────────────────────────────────────────────────────

      case SOCKET_SEND_MESSAGE:
      case SOCKET_EDIT_MESSAGE:
      case SOCKET_REGENERATE: {
        if (!socket?.connected) {
          console.warn('Cannot send: not connected')
          const error = new Error(
            'Chat message send attempted while disconnected'
          )
          captureSocketFailure('chat', 'send', error, {
            active: socket?.active,
          })
          dispatch({
            type: 'websocket/error',
            payload: { error: 'Socket is not connected' },
          })
          return next(typedAction)
        }

        socket.emit(
          TURN_EVENTS[typedAction.type],
          typedAction.payload as Record<string, unknown>,
          (response) => {
            if (!response.success) {
              dispatch({
                type: 'socket/sendError',
                payload: { error: response.error },
              })
            }
          }
        )
        break
      }

      // ─────────────────────────────────────────────────────────────────────
      // Artifacts
      // ─────────────────────────────────────────────────────────────────────

      case SOCKET_CONTINUE_ARTIFACT: {
        if (!socket?.connected) return next(typedAction)

        socket.emit(
          'continue_artifact',
          typedAction.payload as { conversationId: string; artifactId: number },
          (response) => {
            if (!response.success) {
              dispatch({
                type: 'socket/artifactError',
                payload: { error: response.error },
              })
            }
          }
        )
        break
      }

      case SOCKET_PAUSE_ARTIFACT: {
        if (!socket?.connected) return next(typedAction)

        socket.emit(
          'pause_artifact',
          typedAction.payload as { conversationId: string; artifactId: number },
          (response) => {
            if (!response.success) {
              dispatch({
                type: 'socket/artifactError',
                payload: { error: response.error },
              })
            }
          }
        )
        break
      }

      // Resolves to why the stop was not applied, or null once it was.
      case SOCKET_STOP_GENERATION: {
        const activeSocket = socket
        if (!activeSocket?.connected) {
          return Promise.resolve<SocketFailure>(
            "Couldn't stop: the chat is reconnecting. Try again in a moment."
          )
        }
        return new Promise<SocketFailure>((resolve) => {
          activeSocket.timeout(ACK_TIMEOUT_MS).emit(
            'stop_generation',
            typedAction.payload as {
              conversationId: string
              messageId?: string
            },
            (err, response) => {
              if (err) {
                resolve(
                  "The server didn't confirm the stop. Check your connection and try again."
                )
              } else if (response.error) {
                resolve(`Couldn't stop this answer: ${response.error}`)
              } else if (!response.success) {
                resolve('This answer had already finished.')
              } else {
                resolve(null)
              }
            }
          )
        })
      }

      // Resolves to why the answer was not recorded, or null once it was.
      case SOCKET_RESPOND_TOOL_APPROVAL: {
        const activeSocket = socket
        if (!activeSocket?.connected) {
          return Promise.resolve<SocketFailure>(
            'The chat is reconnecting. Try again in a moment.'
          )
        }
        return new Promise<SocketFailure>((resolve) => {
          activeSocket
            .timeout(ACK_TIMEOUT_MS)
            .emit(
              'respond_tool_approval',
              typedAction.payload as unknown as ToolApprovalPayload,
              (err, response) => {
                resolve(
                  err
                    ? "The server didn't confirm your answer. Try again."
                    : (response.error ?? null)
                )
              }
            )
        })
      }

      // ─────────────────────────────────────────────────────────────────────
      // Voice Input
      // ─────────────────────────────────────────────────────────────────────

      case SOCKET_SEND_VOICE_MESSAGE: {
        if (!socket?.connected) {
          console.warn('Cannot send voice message: not connected')
          return next(typedAction)
        }

        const { conversationId, audioBlob, language } = typedAction.payload as {
          conversationId: string
          audioBlob: Blob
          language?: string
        }

        // Convert Blob to base64
        const reader = new FileReader()
        reader.onloadend = () => {
          const base64Data = reader.result as string
          // Extract base64 content (remove data URL prefix)
          const base64 = base64Data.split(',')[1]
          // Get audio format from MIME type (e.g., 'audio/webm' -> 'webm')
          const audioFormat =
            audioBlob.type.split('/')[1]?.split(';')[0] || 'webm'

          socket?.emit(
            'send_voice_message',
            {
              conversationId,
              audio: base64,
              audioFormat,
              language: language || 'auto',
            },
            (response: SocketResponse) => {
              if (!response.success) {
                dispatch({
                  type: 'socket/voiceError',
                  payload: { error: response.error },
                })
              }
            }
          )
        }
        reader.onerror = () => {
          dispatch({
            type: 'socket/voiceError',
            payload: { error: 'Failed to read audio data' },
          })
        }
        reader.readAsDataURL(audioBlob)
        break
      }
    }

    return next(typedAction)
  }
}

// Export middleware instance
export const socketMiddleware = createSocketMiddleware()
