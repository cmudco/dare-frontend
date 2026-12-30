/**
 * useSocketConnection - Socket.IO connection management hook
 *
 * Manages BOTH chat and workflow socket connections at the app root level.
 * Should be used once at the app root level.
 */

import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/redux/store'
import { hasSession } from '@/utils/authTokens'
import {
  socketConnect,
  socketDisconnect,
} from '@/redux/middleware/socketMiddleware'
import {
  workflowSocketConnect,
  workflowSocketDisconnect,
} from '@/redux/middleware/workflowSocketMiddleware'

export function useSocketConnection() {
  const dispatch = useDispatch<AppDispatch>()
  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.user
  )
  const chatConnected = useSelector(
    (state: RootState) => state.socket.connected
  )
  const workflowStatus = useSelector(
    (state: RootState) => state.workflowBuilder.builder.wsConnectionStatus
  )

  useEffect(() => {
    if (isAuthenticated && user && hasSession()) {
      if (!chatConnected) dispatch(socketConnect())
      if (workflowStatus === 'disconnected') dispatch(workflowSocketConnect())
    }

    // Unconditional: a socket that is mid-reconnect counts as disconnected, and
    // would otherwise keep retrying after sign-out.
    if (!isAuthenticated) {
      dispatch(socketDisconnect())
      dispatch(workflowSocketDisconnect())
    }
  }, [isAuthenticated, user, chatConnected, workflowStatus, dispatch])
}
