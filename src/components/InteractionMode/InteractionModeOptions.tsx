import { OptionList } from '@/components/ui/option-list'
import {
  INTERACTION_MODE_OPTIONS,
  type InteractionMode,
} from '@/utils/constants/interactionMode'
import { InteractionModeIcon } from './InteractionModeIcon'

interface InteractionModeOptionsProps {
  value: InteractionMode
  onChange: (mode: InteractionMode) => void
  disabled?: boolean
}

/** The three modes, each with what it means in one sentence. */
export const InteractionModeOptions = (props: InteractionModeOptionsProps) => (
  <OptionList
    legend='AI interaction mode'
    options={INTERACTION_MODE_OPTIONS}
    renderIcon={(mode, className) => (
      <InteractionModeIcon mode={mode} className={className} />
    )}
    {...props}
  />
)
