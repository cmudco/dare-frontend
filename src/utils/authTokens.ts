/**
 * The browser's half of the session: the one place tokens are saved, read,
 * renewed and cleared.
 *
 * An access token lasts an hour. Everything that sends one asks `accessToken()`,
 * which renews it a minute before it lapses, so the user is never signed out
 * while the refresh token is good. Each renewal returns a new refresh token and
 * the backend retires the old one.
 */
import axios, { isAxiosError } from 'axios'
import { config } from '@/config/environment'

const ACCESS_TOKEN = 'token'
const REFRESH_TOKEN = 'refreshToken'
const REFRESH_URL = `${config.apiUrl}/users/api/dj-rest-auth/token/refresh/`
const EXPIRY_MARGIN_MS = 60_000
const RENEWAL_LOCK = 'dare-session-renewal'

/** The refresh token was refused: the session is over and the user must sign in. */
export class SessionExpiredError extends Error {}

let sessionExpiredListener: (() => void) | null = null

export const saveTokens = ({
  access,
  refresh,
}: {
  access?: string
  refresh?: string
}): void => {
  if (access) localStorage.setItem(ACCESS_TOKEN, access)
  if (refresh) localStorage.setItem(REFRESH_TOKEN, refresh)
}

export const storedRefreshToken = (): string | null =>
  localStorage.getItem(REFRESH_TOKEN)

export const hasSession = (): boolean =>
  Boolean(localStorage.getItem(ACCESS_TOKEN))

export const clearTokens = (): void => {
  localStorage.removeItem(ACCESS_TOKEN)
  localStorage.removeItem(REFRESH_TOKEN)
}

export const whenSessionExpires = (listener: () => void): void => {
  sessionExpiredListener = listener
}

const expiresAt = (token: string): number => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).exp * 1000
  } catch {
    return 0
  }
}

const isFresh = (token: string): boolean =>
  expiresAt(token) - Date.now() > EXPIRY_MARGIN_MS

const renew = async (refused: string | null): Promise<string> => {
  // Another tab, or another caller here, may have renewed while this one waited.
  const current = localStorage.getItem(ACCESS_TOKEN)
  if (current && current !== refused && isFresh(current)) return current

  const refresh = storedRefreshToken()
  if (!refresh) throw new SessionExpiredError('There is no session to renew.')
  try {
    const { data } = await axios.post(REFRESH_URL, { refresh })
    saveTokens(data)
    return data.access
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      sessionExpiredListener?.()
      throw new SessionExpiredError('Your session has expired.')
    }
    throw error
  }
}

/**
 * A new access token, replacing `refused` (the one that expired or was turned
 * away). Every tab renews under one lock: a refresh token works once, so two
 * renewals racing with the same one would sign the slower tab out.
 */
export const refreshSession = (refused: string | null): Promise<string> =>
  navigator.locks.request(RENEWAL_LOCK, () => renew(refused))

/** An access token good for at least another minute, or null when signed out. */
export const accessToken = async (): Promise<string | null> => {
  const token = localStorage.getItem(ACCESS_TOKEN)
  if (!token) return null
  return isFresh(token) ? token : refreshSession(token)
}

/** Socket.IO's `auth` option: a fresh token on every connection attempt. */
export const socketAuth = (callback: (data: object) => void): void => {
  accessToken()
    .then((token) => callback(token ? { token } : {}))
    .catch(() => callback({}))
}
