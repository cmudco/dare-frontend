import { config } from '@/config/environment'

const OWN_ORIGINS = new Set([
  window.location.origin,
  new URL(config.apiUrl, window.location.origin).origin,
])

/** Addresses the browser asks no site for; `streamdown:` marks a half-written picture. */
const LOCAL_PROTOCOLS = ['data:', 'blob:', 'streamdown:']

/** Whether showing this picture asks nothing of another site. */
export const isOwnPicture = (src: string): boolean => {
  if (!URL.canParse(src, window.location.origin)) return false
  const { protocol, origin } = new URL(src, window.location.origin)
  return LOCAL_PROTOCOLS.includes(protocol) || OWN_ORIGINS.has(origin)
}
