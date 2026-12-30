import { useCallback } from 'react'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '../redux/store'
import {
  socketStopGeneration,
  type SocketFailure,
} from '../redux/middleware/socketMiddleware'

/** Stops a running reply; resolves to why it was not stopped, or null. */
export function useStopGeneration() {
  const dispatch = useDispatch<AppDispatch>()

  // The middleware answers this action with the server's verdict.
  return useCallback(
    (conversationId: string, messageId?: string): Promise<SocketFailure> =>
      dispatch(
        socketStopGeneration(conversationId, messageId)
      ) as unknown as Promise<SocketFailure>,
    [dispatch]
  )
}
