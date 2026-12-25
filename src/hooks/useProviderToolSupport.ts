import {
  selectAssessmentAllows,
  selectIsAssessmentLocked,
} from '@/redux/assessmentSlice'
import { useAppSelector } from '@/redux/hooks'
import { AssessmentFeature } from '@/redux/types/assessment'
import type { PickerModel, WalletMeta } from '@/redux/types/conversation'
import { ProviderTool } from '@/utils/constants/interactionMode'
import { supportsCodeSandbox } from '@/utils/modelConfigUtils'

export interface ProviderToolSupport {
  tool: ProviderTool
  disabledReason?: string
}

/** The provider tools this model and wallet can use, in display order. */
export const useProviderToolSupport = (
  model: PickerModel | undefined,
  walletMeta: WalletMeta | null
): ProviderToolSupport[] => {
  const assessmentLocked = useAppSelector(selectIsAssessmentLocked)
  const assessmentAllowsWebSearch = useAppSelector(
    selectAssessmentAllows(AssessmentFeature.WEB_SEARCH)
  )
  // Legacy wallets send no capability flags; treat that as fully capable.
  const webSearch =
    assessmentAllowsWebSearch &&
    (walletMeta?.supportsWebSearch ?? true) &&
    (model?.supportsWebSearch ?? true)
  const provider = model?.provider?.toLowerCase()
  const webFetch = webSearch && (provider === 'claude' || provider === 'gemini')

  return [
    ...(webSearch ? [{ tool: ProviderTool.WEB_SEARCH }] : []),
    ...(webFetch ? [{ tool: ProviderTool.WEB_FETCH }] : []),
    ...(assessmentLocked
      ? []
      : [
          {
            tool: ProviderTool.CODE_SANDBOX,
            disabledReason: supportsCodeSandbox(model, walletMeta)
              ? undefined
              : 'Pick an OpenAI or Claude model to use it.',
          },
        ]),
  ]
}
