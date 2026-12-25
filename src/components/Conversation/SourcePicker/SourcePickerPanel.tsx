import { MotionConfig } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { getFiles } from '@/redux/asyncThunks/file'
import { useAppDispatch } from '@/redux/hooks'
import ChatSources from './ChatSources'
import SourceBrowser from './SourceBrowser'
import { useChatSources } from './useChatSources'
import { useSourceCatalog } from './useSourceCatalog'

interface SourcePickerPanelProps {
  onDone: () => void
}

/** Pick on the left; the right shows what the AI will search and read. */
const SourcePickerPanel = ({ onDone }: SourcePickerPanelProps) => {
  const dispatch = useAppDispatch()
  const catalog = useSourceCatalog()
  const { used, usedKeys, toggle, setUse, clear, setSettings } =
    useChatSources(catalog)

  if (catalog.status !== 'succeeded') {
    return (
      <div
        role='status'
        className='flex h-[29rem] flex-col items-center justify-center gap-3 text-sm text-muted-foreground'
      >
        {catalog.status === 'loading' ? (
          'Loading your sources…'
        ) : (
          <>
            Your sources could not be loaded.
            <Button
              variant='outline'
              size='sm'
              onClick={() => dispatch(getFiles())}
            >
              Try again
            </Button>
          </>
        )}
      </div>
    )
  }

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
