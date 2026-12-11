import type { Project } from '@/redux/types/project'
import { documentUploadProblem, MEDIA_MIME } from '@/utils/files'

export const projectSourceCount = (project: Project) =>
  project.fileIds.length + project.folderIds.length + project.libraryIds.length

/** Why a dropped file cannot become a project source, or null when it can. */
export const projectUploadProblem = (file: File): string | null =>
  MEDIA_MIME.test(file.type)
    ? `“${file.name}” is media; projects search documents only.`
    : documentUploadProblem(file)

const compactTokens = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** "42K", "1.2M": a token count at a glance. */
export const formatCompactTokens = (tokens: number) =>
  compactTokens.format(tokens)

/** "~42K tokens" — estimates are rough, so they read as approximate. */
export const formatTokenEstimate = (tokens: number) =>
  `~${compactTokens.format(tokens)} tokens`

/** Counted by the model's own tokenizer: "42K tokens"; otherwise an estimate. */
export const formatTokenCount = (tokens: number, estimated: boolean) =>
  estimated
    ? `${formatTokenEstimate(tokens)}, estimated`
    : `${compactTokens.format(tokens)} tokens`
