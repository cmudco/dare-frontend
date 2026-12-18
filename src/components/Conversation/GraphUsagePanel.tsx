import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { ChevronDown, Search, Share2 } from 'lucide-react'

import type { RootState } from '@/redux/store'
import type { RetrievalTrace } from '@/redux/types/conversation'

import RouteGraph from './RouteGraph'
import { graphUsageOf, type GraphChain } from './graphUsage'

const SHOWN_CHAINS = 3

const Score = ({
  label,
  value,
  detail,
}: {
  label: string
  value: number
  detail?: string
}) => (
  <div className='min-w-0 rounded-md bg-background p-2'>
    <p className='text-base leading-tight font-semibold tabular-nums'>
      {value}
    </p>
    <p className='truncate text-[11px] text-muted-foreground'>{label}</p>
    {detail && (
      <p className='truncate text-[11px] text-muted-foreground'>{detail}</p>
    )}
  </div>
)

const sourcesOf = (chain: GraphChain): string =>
  Object.entries(
    chain.snippets.reduce<Record<string, string[]>>((byFile, entry) => {
      const ids = (byFile[entry.sourceRef] ??= [])
      if (entry.citationId) ids.push(entry.citationId)
      return byFile
    }, {})
  )
    .map(([file, ids]) => (ids.length ? `${file} · ${ids.join(', ')}` : file))
    .join(' · ')

const Chain = ({ chain, cited }: { chain: GraphChain; cited: boolean }) => (
  <li className='rounded-md bg-background p-2'>
    {chain.facts.map((fact) => (
      <p key={fact} className='text-xs text-foreground'>
        {fact}
      </p>
    ))}
    <div className='mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground'>
      <span className='min-w-0 break-all'>{sourcesOf(chain)}</span>
      {cited && <span className='font-medium text-primary'>Cited</span>}
    </div>
  </li>
)

/** Says whether the graph changed this answer's evidence, in sentences first. */
const GraphUsagePanel = ({
  trace,
  citedIds,
}: {
  trace: RetrievalTrace
  citedIds: ReadonlySet<string>
}) => {
  const [showMap, setShowMap] = useState(false)
  const graphIds = useSelector(
    (state: RootState) => state.conversation.selectedGraphIds
  )
  const usage = graphUsageOf(trace)
  if (!usage) return null
  const Icon = usage.helped ? Share2 : Search
  const final = trace.finalEvidence ?? []
  const cited = final.filter(
    (entry) => entry.citationId && citedIds.has(entry.citationId)
  )
  const citedFromGraph = cited.filter(
    (entry) => entry.origin && entry.origin !== 'search'
  ).length
  const isCited = (chain: GraphChain) =>
    chain.snippets.some(
      (entry) => entry.citationId && citedIds.has(entry.citationId)
    )
  const chains = [...usage.chains].sort(
    (a, b) => Number(isCited(b)) - Number(isCited(a))
  )
  const hidden = chains.length - SHOWN_CHAINS
  const showScore = !!usage.score && usage.helped
  const relationshipsLink =
    graphIds.length === 1
      ? `/knowledge-graphs/${graphIds[0]}?tab=relationships`
      : '/knowledge-graphs'
  return (
    <div className='my-1.5 min-w-0 rounded-md border border-border bg-muted/30 p-2'>
      <div className='flex items-center gap-1.5 text-xs font-medium text-foreground'>
        <Icon className='h-3.5 w-3.5 shrink-0' />
        {usage.title}
      </div>
      <p className='mt-1 text-xs text-muted-foreground'>{usage.summary}</p>
      {chains.length > 0 && (
        <ul className='mt-2 space-y-1.5'>
          {chains.slice(0, SHOWN_CHAINS).map((chain) => (
            <Chain
              key={chain.facts.join('\n')}
              chain={chain}
              cited={isCited(chain)}
            />
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <p className='mt-1 text-[11px] text-muted-foreground'>
          {hidden} more in the route map.
        </p>
      )}
      {usage.namesOnly && (
        <p className='mt-1 text-xs text-foreground'>
          No relationship stated in your documents was used, so the graph
          can&apos;t follow who vouched for, married or worked with whom.{' '}
          <Link
            to={relationshipsLink}
            className='text-muted-foreground underline hover:text-foreground'
          >
            Open relationships
          </Link>
        </p>
      )}
      {usage.connections.map((line) => (
        <p key={line} className='mt-1 text-xs text-foreground'>
          {line}
        </p>
      ))}
      {(usage.showRoute || showScore) && (
        <button
          type='button'
          aria-expanded={showMap}
          onClick={() => setShowMap((open) => !open)}
          className='mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground'
        >
          <ChevronDown
            className={`h-3 w-3 transition-transform ${showMap ? 'rotate-180' : ''}`}
          />
          {showMap ? 'Hide route map' : 'Show route map'}
        </button>
      )}
      {showMap && showScore && usage.score && (
        <div className='mt-2 grid grid-cols-3 gap-1.5'>
          <Score label='Search found' value={usage.score.search} />
          <Score
            label='Graph added'
            value={usage.score.graph}
            detail={
              usage.score.onlyGraph
                ? `${usage.score.onlyGraph} graph only`
                : undefined
            }
          />
          <Score
            label='Answer cited'
            value={cited.length}
            detail={`${citedFromGraph} from the graph`}
          />
        </div>
      )}
      {showMap && usage.showRoute && (
        <>
          <RouteGraph trace={trace} citedIds={citedIds} />
          <div className='mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground'>
            <span className='flex items-center gap-1'>
              <span className='h-px w-4 bg-primary' />
              Stated in your documents
            </span>
            <span className='flex items-center gap-1'>
              <span className='w-4 border-t border-dashed border-muted-foreground' />
              Names in the same chunk
            </span>
            <span className='flex items-center gap-1'>
              <span className='h-2 w-3 rounded-sm border border-primary bg-primary/15' />
              Cited in the answer
            </span>
          </div>
        </>
      )}
    </div>
  )
}

export default GraphUsagePanel
