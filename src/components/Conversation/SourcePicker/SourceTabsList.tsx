import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'

export type SourceTab =
  | 'files'
  | 'embeddings'
  | 'media'
  | 'tags'
  | 'folders'
  | 'libraries'
  | 'graphs'

interface SourceTabsListProps {
  tabs: { value: SourceTab; label: string; count: number }[]
  activeTab: SourceTab
}

const SourceTabsList: React.FC<SourceTabsListProps> = ({ tabs, activeTab }) => (
  <TabsList className='flex w-full overflow-x-auto border-border bg-muted/50'>
    {tabs.map((tab) => (
      <TabsTrigger
        key={tab.value}
        value={tab.value}
        className='relative flex-auto px-1 text-xs text-muted-foreground hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none'
      >
        {activeTab === tab.value && (
          <motion.span
            layoutId='source-tab-pill'
            className='absolute inset-0 rounded-sm bg-background shadow-xs'
            transition={{
              type: 'spring',
              stiffness: 500,
              damping: 34,
            }}
          />
        )}
        <span className='relative'>{tab.label}</span>
        <AnimatePresence initial={false}>
          {tab.count > 0 && (
            <motion.span
              key={tab.count}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 700,
                damping: 20,
              }}
              className='absolute -top-1 -right-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-medium text-primary-foreground tabular-nums'
            >
              {tab.count}
            </motion.span>
          )}
        </AnimatePresence>
      </TabsTrigger>
    ))}
  </TabsList>
)

export default SourceTabsList
