export { triggerBrowserDownload } from '@/utils/download'

export function sanitizeDownloadTitle(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'artifact'
  )
}
