import { cn } from '@/lib/utils'
import type { useReadSize } from '@/hooks/useReadSize'
import type { SourceSizeState } from '@/hooks/useSourceSize'
import { formatCompactTokens } from '../../Projects/projectSources'

type ReadBudgetProps = Pick<
  ReturnType<typeof useReadSize>,
  'measured' | 'tooLong' | 'sandboxTakesFiles'
>

const budgetText = (measured: SourceSizeState, sandboxTakesFiles: boolean) => {
  if (measured.status === 'idle') return null
  if (sandboxTakesFiles) return 'In Code sandbox'
  if (measured.status === 'error') return "Couldn't count tokens"
  if (measured.status !== 'ready' || measured.refreshing) {
    return 'Counting tokens…'
  }
  const { estimatedTokens, tokenLimit, estimated } = measured.size
  return `${estimated ? '~' : ''}${formatCompactTokens(estimatedTokens)} of ${formatCompactTokens(tokenLimit)} tokens`
}

/** How much of the model the documents read in full take up. */
const ReadBudget = ({
  measured,
  tooLong,
  sandboxTakesFiles,
}: ReadBudgetProps) => {
  const text = budgetText(measured, sandboxTakesFiles)
  return (
    <span
      className={cn(
        'text-xs tabular-nums',
        tooLong ? 'font-semibold text-destructive' : 'text-muted-foreground'
      )}
    >
      {text}
    </span>
  )
}

export default ReadBudget
