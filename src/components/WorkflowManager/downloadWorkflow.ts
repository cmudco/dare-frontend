import { triggerBrowserDownload } from '@/utils/download'

export function downloadWorkflow(
  id: number,
  title: string,
  blob: Blob,
  filename: string
) {
  const slug = (title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  const name = filename.trim() || `${slug || `workflow-${id}`}.json`
  triggerBrowserDownload(blob, name)
  return name
}
