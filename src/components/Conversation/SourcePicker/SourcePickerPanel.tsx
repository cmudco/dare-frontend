import { MotionConfig } from 'framer-motion'
import ChatSources from './ChatSources'
import SourceBrowser from './SourceBrowser'
import { useChatSources } from './useChatSources'
import { useSourceCatalog } from './useSourceCatalog'

interface SourcePickerPanelProps {
  onDone: () => void
}

/** Pick on the left; the right shows what the AI will search and read. */
const SourcePickerPanel = ({ onDone }: SourcePickerPanelProps) => {
  const catalog = useSourceCatalog()
  const { used, usedKeys, toggle, setUse, clear, setSettings } =
    useChatSources(catalog)
  return (
    <MotionConfig reducedMotion='user'>
      <div className='@container flex min-h-0 flex-col'>
        <div className='grid min-h-0 overflow-y-auto @xl:h-[29rem] @xl:grid-cols-[minmax(0,1fr)_21rem] @xl:grid-rows-[minmax(0,1fr)] @xl:overflow-hidden'>
          <SourceBrowser
            sources={catalog.sources}
            loadingGraphs={catalog.loadingGraphs}
            usedKeys={usedKeys}
            onToggle={toggle}
          />
          <ChatSources
            used={used}
            onUseChange={setUse}
            onSettingsChange={setSettings}
            onClear={clear}
            onDone={onDone}
          />
        </div>
      </div>
    </MotionConfig>
  )
}

export default SourcePickerPanel
