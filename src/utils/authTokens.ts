/**
 * The browser's half of the session.
 *
 * The refresh token is an HttpOnly cookie no script can read; the access token
 * lives in this module's memory. localStorage holds only a random session id,
 * which is no credential: it says whether someone is signed in, and lets a tab
 * notice that the session it started with has ended or been replaced.
 *
 * Sign-in, renewal and sign-out all rewrite the cookie, and the browser applies
 * whichever response lands last. They run one at a time, across tabs, so a slow
 * renewal can never bring back a session that was signed out or replaced.
 */
import axios, { isAxiosError } from 'axios'
import { config } from '@/config/environment'

const SESSION = 'dareSession'
const REVOCATION_PENDING = 'dareRevocationPending'
const SESSION_LOCK = 'dare-session'
const AUTH_URL = `${config.apiUrl}/users/api/dj-rest-auth`
const COOKIE_REQUEST = { withCredentials: true, timeout: 15_000 }
/** Renew once this much of a token's life has passed. */
const FRESH_FRACTION = 0.9

interface AccessToken {
  value: string
  freshUntil: number
}

export interface SessionToken {
  sessionId: string
  token: string
}

/** The refresh token was refused: the session is over and the user must sign in. */
export class SessionExpiredError extends Error {}

/** The session a request belongs to was signed out or replaced meanwhile. */
export class SessionChangedError extends Error {}

let sessionId = localStorage.getItem(SESSION)
let access: AccessToken | null = null
let sessionExpiredListener: (() => void) | null = null

const withSessionLock = <T>(task: () => Promise<T>): Promise<T> =>
  navigator.locks.request(SESSION_LOCK, task)

// Measured from when the token arrives, so a wrong device clock does not matter.
const received = (token: string): AccessToken => {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const { exp, iat } = JSON.parse(atob(payload))
  return {
    value: token,
    freshUntil: Date.now() + (exp - iat) * 1000 * FRESH_FRACTION,
  }
}

/** Whether this tab's session is still the browser's current one. */
export const hasSession = (): boolean =>
  sessionId !== null && localStorage.getItem(SESSION) === sessionId

/** Throws when session `id` was signed out or replaced meanwhile. */
export const requireSession = (id: string): void => {
  if (sessionId !== id || !hasSession())
    throw new SessionChangedError(
      'You signed out or switched accounts before this finished.'
    )
}

/** Forgets the session in this browser. `signOut` also revokes it. */
export const endSession = (): void => {
  if (hasSession()) localStorage.removeItem(SESSION)
  sessionId = null
  access = null
}

/**
 * Ties work made of several requests to the session it starts in. The returned
 * check throws once that session has ended; without it, the later requests would
 * run as whoever is signed in by then.
 */
export const pinSession = (): (() => void) => {
  const id = sessionId
  if (id === null) throw new SessionExpiredError('Your session has expired.')
  return () => requireSession(id)
}

/** Runs a sign-in request; a response with an access token starts a session. */
export const signIn = <T extends { access?: string }>(
  request: () => Promise<T>
): Promise<T> =>
  withSessionLock(async () => {
    const data = await request()
    if (data.access) {
      access = received(data.access)
      sessionId = crypto.randomUUID()
      localStorage.setItem(SESSION, sessionId)
      localStorage.removeItem(REVOCATION_PENDING)
    }
    return data
  })

const revoke = (): Promise<void> =>
  withSessionLock(async () => {
    // Someone signed in while this waited: the cookie is their session now.
    if (localStorage.getItem(SESSION)) return
    await axios.post(`${AUTH_URL}/logout/`, null, {
      ...COOKIE_REQUEST,
      // 401: the backend already refuses this session.
      validateStatus: (status) => status === 200 || status === 401,
    })
    localStorage.removeItem(REVOCATION_PENDING)
  })

/**
 * Ends the session here at once, then revokes it. No script can delete the
 * cookie, so a revocation that does not get through stays pending for
 * `finishSignOut`.
 */
export const signOut = async (): Promise<void> => {
  if (!hasSession()) return endSession()
  localStorage.setItem(REVOCATION_PENDING, 'true')
  endSession()
  await revoke()
}

/** Completes a sign-out the backend never heard about. */
export const finishSignOut = async (): Promise<void> => {
  if (localStorage.getItem(REVOCATION_PENDING)) await revoke()
}

export const whenSessionExpires = (listener: () => void): void => {
  sessionExpiredListener = listener
}

/** Calls back when another tab signs out or signs in as someone else. */
export const whenSessionChangesElsewhere = (
  listener: () => void
): (() => void) => {
  const onStorage = ({ key }: StorageEvent) => {
    const sessionTouched = key === SESSION || key === null
    if (sessionTouched && sessionId !== null && !hasSession()) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

/**
 * A new access token for session `id`, replacing `refused` (the one that went
 * stale or was turned away). Callers that ask together share one renewal.
 */
export const renewToken = (
  refused: string | null,
  id: string
): Promise<string> =>
  withSessionLock(async () => {
    requireSession(id)
    if (access && access.value !== refused && Date.now() < access.freshUntil)
      return access.value
    try {
      const { data } = await axios.post(
        `${AUTH_URL}/token/refresh/`,
        null,
        COOKIE_REQUEST
      )
      requireSession(id)
      access = received(data.access)
      return access.value
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 401) throw error
      requireSession(id)
      endSession()
      sessionExpiredListener?.()
      throw new SessionExpiredError('Your session has expired.')
    }
  })

/** This tab's session and a fresh token for it, or null when signed out. */
export const sessionToken = async (): Promise<SessionToken | null> => {
  if (sessionId === null) return null
  const id = sessionId
  requireSession(id)
  const token =
    access && Date.now() < access.freshUntil
      ? access.value
      : await renewToken(access?.value ?? null, id)
  return { sessionId: id, token }
}

export const accessToken = async (): Promise<string | null> =>
  (await sessionToken())?.token ?? null

/** Socket.IO's `auth` option: a fresh token on every connection attempt. */
export const socketAuth = (callback: (data: object) => void): void => {
  accessToken()
    .then((token) => callback(token ? { token } : {}))
    .catch(() => callback({}))
}
