import {
  selectReadFileIds,
  selectSelectedPickerEntry,
} from '@/redux/conversationSlice'
import { useAppSelector } from '@/redux/hooks'
import { supportsCodeSandbox } from '@/utils/modelConfigUtils'
import { useSourceSize } from './useSourceSize'

const NO_FOLDERS: number[] = []

/** What the chat's read-in-full documents take on the chosen model. */
export const useReadSize = () => {
  const fileIds = useAppSelector(selectReadFileIds)
  const model = useAppSelector(selectSelectedPickerEntry)
  const walletMeta = useAppSelector(
    (state) => state.conversation.activeWalletMeta
  )
  const selectedModel = useAppSelector(
    (state) => state.conversation.selectedModel
  )
  const sandboxOn = useAppSelector(
    (state) =>
      state.conversation.activeConversation?.codeSandboxEnabled ??
      state.conversation.codeSandboxEnabled
  )
  const sandboxAvailable = supportsCodeSandbox(model, walletMeta)
  const measured = useSourceSize(fileIds, NO_FOLDERS, selectedModel)
  // With Code sandbox on, files go to the sandbox instead of the prompt.
  const sandboxTakesFiles = sandboxOn && sandboxAvailable
  const tooLong =
    !sandboxTakesFiles &&
    measured.status === 'ready' &&
    !measured.refreshing &&
    !measured.size.fitsFullFiles
  return { measured, tooLong, sandboxAvailable, sandboxTakesFiles }
}
