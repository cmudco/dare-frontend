import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Wallet as WalletIcon, Key, Network } from 'lucide-react'
import { Transaction, TransactionSummary } from '@/redux/types/billing'
import { TransactionTable } from './TransactionTable'
import { TransactionTab } from '@/utils/constants/billing'

interface TransactionTabsProps {
  transactions: Transaction[]
  summary: TransactionSummary
  loading: boolean
  activeTab: TransactionTab
  onTabChange: (tab: TransactionTab) => void
  showPlatformColumn: boolean
}

const tabClassName =
  'min-h-11 min-w-0 flex-wrap gap-x-1.5 gap-y-0.5 px-1.5 whitespace-normal @max-md:[&>svg]:hidden'

export const TransactionTabs = ({
  transactions,
  summary,
  loading,
  activeTab,
  onTabChange,
  showPlatformColumn,
}: TransactionTabsProps) => {
  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange(value as TransactionTab)}
      className='@container w-full'
    >
      <TabsList
        aria-label='Transaction type'
        className='mb-4 grid h-auto w-full grid-cols-2 items-stretch gap-1 @max-[14rem]:grid-cols-1 @3xl:grid-cols-4'
      >
        <TabsTrigger value={TransactionTab.ALL} className={tabClassName}>
          All
          <span className='text-xs text-muted-foreground'>({summary.all})</span>
        </TabsTrigger>
        <TabsTrigger value={TransactionTab.WALLET} className={tabClassName}>
          <WalletIcon size={14} />
          Wallet
          <span className='text-xs text-muted-foreground'>
            ({summary.wallet})
          </span>
        </TabsTrigger>
        <TabsTrigger value={TransactionTab.OWN_API} className={tabClassName}>
          <Key size={14} />
          <span>
            Personal API Keys{' '}
            <span className='text-xs text-muted-foreground'>
              ({summary.ownApi})
            </span>
          </span>
        </TabsTrigger>
        <TabsTrigger value={TransactionTab.LITELLM} className={tabClassName}>
          <Network size={14} />
          LiteLLM
          <span className='text-xs text-muted-foreground'>
            ({summary.litellm})
          </span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value={activeTab} className='m-0'>
        <TransactionTable
          transactions={transactions}
          loading={loading}
          showAmount={
            activeTab !== TransactionTab.OWN_API &&
            activeTab !== TransactionTab.LITELLM
          }
          showReferenceAmount={activeTab === TransactionTab.LITELLM}
          showBillingMode={activeTab === TransactionTab.ALL}
          showPlatform={showPlatformColumn}
        />
      </TabsContent>
    </Tabs>
  )
}
