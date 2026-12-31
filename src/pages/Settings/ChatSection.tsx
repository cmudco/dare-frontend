import ConversationSettingsForm from '@/components/Auth/ConversationSettingsForm'
import { InteractionModeSettings } from '@/components/InteractionMode/InteractionModeSettings'
import { ProactiveHelpSettings } from '@/components/Suggestion/ProactiveHelpSettings'
import ApiKeysManagement from '@/components/Settings/ApiKeysManagement'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'

const ChatSection = () => {
  const enableByok = useFeatureFlag('enableByok')
  return (
    <div className='space-y-6'>
      <InteractionModeSettings />
      <ProactiveHelpSettings />
      <ConversationSettingsForm />
      {enableByok && <ApiKeysManagement />}
    </div>
  )
}

export default ChatSection
