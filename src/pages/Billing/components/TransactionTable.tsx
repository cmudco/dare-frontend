import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { Skeleton } from '@/components/ui/skeleton'
import { Wallet as WalletIcon, Key, Network, DatabaseZap } from 'lucide-react'
import { Transaction } from '@/redux/types/billing'
import { BillingMode, PlatformFilter } from '@/utils/constants/billing'

interface TransactionTableProps {
  transactions: Transaction[]
  loading: boolean
  showAmount?: boolean
  showReferenceAmount?: boolean
  showBillingMode?: boolean
  showPlatform?: boolean
}

export const TransactionTable = ({
  transactions,
  loading,
  showAmount = true,
  showReferenceAmount = false,
  showBillingMode = false,
  showPlatform = false,
}: TransactionTableProps) => {
  if (loading) {
    return (
      <div className='space-y-4'>
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className='h-12 w-full' />
        ))}
      </div>
    )
  }

  // base columns: message, llm, tokens, date
  const columnCount =
    (showAmount ? 1 : 0) +
    (showReferenceAmount ? 1 : 0) +
    (showBillingMode ? 1 : 0) +
    (showPlatform ? 1 : 0) +
    4

  return (
    <Table
      role='table'
      aria-label='Transactions'
      className='table-fixed @max-[60rem]:block'
    >
      <TableHeader role='rowgroup' className='@max-[60rem]:sr-only'>
        <TableRow>
          {showAmount && <TableHead className='w-28'>Amount</TableHead>}
          {showReferenceAmount && (
            <TableHead className='w-36'>Est. Cost</TableHead>
          )}
          <TableHead>Message</TableHead>
          <TableHead className='w-36'>LLM</TableHead>
          <TableHead className='w-32 text-center'>Tokens</TableHead>
          {showBillingMode && (
            <TableHead className='w-28'>Billing Mode</TableHead>
          )}
          {showPlatform && <TableHead className='w-24'>Platform</TableHead>}
          <TableHead className='w-28'>Date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody role='rowgroup' className='@max-[60rem]:block'>
        {transactions.length === 0 ? (
          <TableRow className='@max-[60rem]:block'>
            <TableCell
              colSpan={columnCount}
              className='text-center @max-[60rem]:block'
            >
              No transactions found.
            </TableCell>
          </TableRow>
        ) : (
          transactions.map((transaction) => (
            <TableRow
              key={transaction.id}
              role='row'
              className='@max-[60rem]:grid @max-[60rem]:grid-cols-[minmax(0,1fr)_auto] @max-[60rem]:items-center @max-[60rem]:gap-2 @max-[60rem]:py-4 @max-[60rem]:[&>td]:min-w-0 @max-[60rem]:[&>td]:p-0'
            >
              {showAmount && (
                <TableCell
                  role='cell'
                  className='tabular-nums @max-[60rem]:col-start-2 @max-[60rem]:row-start-1 @max-[60rem]:max-w-24 @max-[60rem]:self-start @max-[60rem]:text-right @max-[60rem]:wrap-anywhere'
                >
                  <div className='flex flex-col'>
                    <span>{transaction.displayAmount}</span>
                    {transaction.displayReferenceAmount && (
                      <span className='text-xs text-muted-foreground'>
                        {transaction.displayReferenceAmount} at DARE rates
                      </span>
                    )}
                  </div>
                </TableCell>
              )}
              {showReferenceAmount && (
                <TableCell role='cell' className='@max-[60rem]:col-span-full'>
                  <span className='block text-xs text-muted-foreground @min-[60rem]:hidden'>
                    Est. Cost
                  </span>
                  {transaction.displayReferenceAmount ? (
                    <div className='flex flex-col'>
                      <span>{transaction.displayReferenceAmount}</span>
                      <span className='text-xs text-muted-foreground'>
                        at DARE rates, not charged
                      </span>
                    </div>
                  ) : (
                    <span className='text-muted-foreground'>N/A</span>
                  )}
                </TableCell>
              )}
              <TableCell
                role='cell'
                className={
                  showAmount
                    ? '@max-[60rem]:col-start-1 @max-[60rem]:row-start-1'
                    : '@max-[60rem]:col-span-full'
                }
              >
                <span
                  className='line-clamp-2 text-sm wrap-anywhere @max-[60rem]:font-medium'
                  title={transaction.message}
                >
                  {transaction.message}
                </span>
              </TableCell>
              <TableCell
                role='cell'
                className='wrap-anywhere @max-[60rem]:col-span-full @max-[60rem]:text-muted-foreground'
              >
                {transaction.llmName || 'N/A'}
              </TableCell>
              <TableCell
                role='cell'
                className='whitespace-nowrap tabular-nums @max-[60rem]:col-span-full'
              >
                <div className='flex flex-col @max-[60rem]:flex-row @max-[60rem]:flex-wrap @max-[60rem]:items-baseline @max-[60rem]:gap-x-3'>
                  <span className='text-xs font-medium @min-[60rem]:hidden'>
                    Tokens
                  </span>
                  <div className='text-center'>
                    <span className='text-xs text-muted-foreground'>
                      input{' '}
                    </span>
                    <span className='text-sm font-medium text-foreground'>
                      {transaction.inputTokens}
                    </span>
                  </div>
                  <div className='text-center'>
                    <span className='text-xs text-muted-foreground'>
                      output{' '}
                    </span>
                    <span className='text-sm font-medium text-foreground'>
                      {transaction.outputTokens}
                    </span>
                  </div>
                  {(transaction.cachedInputTokens ?? 0) > 0 && (
                    <div
                      className='flex items-center justify-center gap-1 text-amber-600'
                      title='Input tokens served from the provider prompt cache'
                    >
                      <DatabaseZap size={12} />
                      <span className='text-xs'>
                        {transaction.cachedInputTokens?.toLocaleString()} cached
                      </span>
                    </div>
                  )}
                </div>
              </TableCell>
              {showBillingMode && (
                <TableCell role='cell'>
                  <div className='flex items-center gap-1'>
                    {transaction.billingMode === BillingMode.WALLET && (
                      <>
                        <WalletIcon size={14} className='text-teal-500' />
                        <span className='text-xs'>Wallet</span>
                      </>
                    )}
                    {transaction.billingMode === BillingMode.OWN_API && (
                      <>
                        <Key size={14} className='text-purple-500' />
                        <span className='text-xs'>Own API</span>
                      </>
                    )}
                    {transaction.billingMode === BillingMode.LITELLM && (
                      <>
                        <Network size={14} className='text-indigo-500' />
                        <span className='text-xs'>LiteLLM</span>
                      </>
                    )}
                  </div>
                </TableCell>
              )}
              {showPlatform && (
                <TableCell role='cell'>
                  <div className='flex items-center gap-1'>
                    {transaction.platform === PlatformFilter.SOCRATIC_BOTS ? (
                      <>
                        <span className='text-xs'>Socratic Bots</span>
                      </>
                    ) : (
                      <>
                        <span className='text-xs'>DARE</span>
                      </>
                    )}
                  </div>
                </TableCell>
              )}
              <TableCell
                role='cell'
                className='whitespace-nowrap @max-[60rem]:col-span-full'
              >
                <div className='flex flex-col @max-[60rem]:flex-row @max-[60rem]:flex-wrap @max-[60rem]:items-baseline @max-[60rem]:gap-x-2'>
                  <span className='text-sm'>
                    {new Date(transaction.createdAt).toLocaleDateString()}
                  </span>
                  <span className='text-xs text-muted-foreground'>
                    {new Date(transaction.createdAt).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
