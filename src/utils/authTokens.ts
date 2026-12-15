/**
 * The one place the sign-in tokens are saved and cleared in the browser.
 *
 * Signing out must clear the refresh token too, and send it to the backend so
 * it is revoked: a refresh token left behind keeps the session alive.
 */

const ACCESS_TOKEN = 'token'
const REFRESH_TOKEN = 'refreshToken'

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

export const clearTokens = (): void => {
  localStorage.removeItem(ACCESS_TOKEN)
  localStorage.removeItem(REFRESH_TOKEN)
}
