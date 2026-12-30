export function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Safari starts the download asynchronously; revoking now loses the filename.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Spaces, control characters and what Windows forbids. */
const NOT_IN_FILE_NAMES = /[\s_\p{Cc}/\\:*?"<>|]+/gu
const LONGEST_STEM = 80

/** As the server names files: `Park Visits: 2024` is `park_visits_2024.pptx`. */
export const fileName = (title: string, extension: string) => {
  const stem = title
    .toLowerCase()
    .replace(NOT_IN_FILE_NAMES, '_')
    .slice(0, LONGEST_STEM)
    .replace(/^[_.]+|[_.]+$/g, '')
  return `${stem || 'artifact'}.${extension}`
}
