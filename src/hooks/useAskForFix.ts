import type { Artifact } from '@/redux/types/artifact'
import { useQuickMessage } from './useQuickMessage'

/** Asks the model to put right what did not work, while it can. */
export const useAskForFix = ({ title, kind }: Artifact) => {
  const { send, canMake } = useQuickMessage()
  return canMake
    ? () => send(`"${title}" did not work. Please fix it.`, kind)
    : undefined
}
