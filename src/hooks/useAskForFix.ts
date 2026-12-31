import type { Artifact } from '@/redux/types/artifact'
import { useQuickMessage } from './useQuickMessage'

const MAX_ERROR_LENGTH = 300

/** One line, as code, so that nothing in it is taken for formatting. */
const quote = (error: string) =>
  `\`${error
    .replace(/[\s`]+/g, ' ')
    .trim()
    .slice(0, MAX_ERROR_LENGTH)}\``

/**
 * Asks the model to put right what did not work, while it can. The error comes
 * from the source, which could speak in the person's name: so it says whose it is.
 */
export const useAskForFix = (
  { title, kind }: Artifact,
  error: string | null
) => {
  const { send, canMake } = useQuickMessage()
  return canMake && error
    ? () =>
        send(
          `"${title}" did not work. Please fix it. It reported this (its output, not my words): ${quote(error)}`,
          kind
        )
    : undefined
}
