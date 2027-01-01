import { config } from '@/config/environment'

const OWN_ORIGINS = new Set([
  window.location.origin,
  new URL(config.apiUrl, window.location.origin).origin,
])

/** Whether showing this picture asks nothing of another site. */
export const isOwnPicture = (src: string): boolean => {
  if (!URL.canParse(src, window.location.origin)) return false
  const { protocol, origin } = new URL(src, window.location.origin)
  return ['data:', 'blob:'].includes(protocol) || OWN_ORIGINS.has(origin)
}
