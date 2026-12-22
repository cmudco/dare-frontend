import { useMemo, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { useSourceSort } from '@/hooks/useSourceSort'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/redux/hooks'
import type { Tag } from '@/redux/types/tags'
import { SourceSort } from '@/utils/constants/project'
import { sortSources } from '@/utils/sourceSort'
import SourceRow from './SourceRow'
import SourceSearchBar from './SourceSearchBar'
import type { PickerSource, SourceKind } from './types'
import { useProjectScope } from './useProjectScope'

const FILTERS: { kind: SourceKind | null; label: string }[] = [
  { kind: null, label: 'All' },
  { kind: 'file', label: 'Files' },
  { kind: 'folder', label: 'Folders' },
  { kind: 'library', label: 'Libraries' },
  { kind: 'graph', label: 'Graphs' },
  { kind: 'media', label: 'Media' },
]

interface SourceBrowserProps {
  sources: PickerSource[]
  loadingGraphs: boolean
  usedKeys: ReadonlySet<string>
  onToggle: (source: PickerSource) => void
}

/** Every source in one list. Rows stay put when picked, so it never jumps. */
const SourceBrowser = ({
  sources,
  loadingGraphs,
  usedKeys,
  onToggle,
}: SourceBrowserProps) => {
  const allTags = useAppSelector((state) => state.tags.tags)
  const scope = useProjectScope()
  const [showAll, setShowAll] = useState(false)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<SourceKind | null>(null)
  const [tag, setTag] = useState<Tag | null>(null)
  const [sort, setSort] = useSourceSort()
  const byDate = sort === SourceSort.NEWEST || sort === SourceSort.OLDEST
  const scopeKeys = showAll ? null : scope?.keys

  const tags = useMemo(() => {
    const inUse = new Set(sources.flatMap((source) => source.tagIds))
    return allTags.filter((item) => inUse.has(item.id))
  }, [allTags, sources])

  const rows = useMemo(() => {
    const words = query.trim().toLowerCase()
    const matches = sources.filter(
      (source) =>
        (!kind || source.kind === kind) &&
        (!tag || source.tagIds.includes(tag.id)) &&
        source.label.toLowerCase().includes(words) &&
        // Graphs and media don't belong to projects, so they are never hidden.
        (!scopeKeys ||
          source.kind === 'graph' ||
          source.kind === 'media' ||
          scopeKeys.has(source.key) ||
          usedKeys.has(source.key))
    )
    return sortSources(matches, sort)
  }, [sources, kind, tag, query, scopeKeys, usedKeys, sort])

  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step) return
    const stops = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(
        'input, [data-source-row]'
      ),
    ]
    const at = stops.indexOf(document.activeElement as HTMLElement)
    if (at < 0) return
    event.preventDefault()
    stops[at + step]?.focus()
  }

  return (
    <section
      aria-label='All sources'
      onKeyDown={moveFocus}
      className='flex min-h-0 min-w-0 flex-col'
    >
      <SourceSearchBar
        query={query}
        onQueryChange={setQuery}
        tags={tags}
        tag={tag}
        onTagChange={setTag}
        sort={sort}
        onSortChange={setSort}
      />
      <div className='flex shrink-0 [scrollbar-width:none] gap-0.5 overflow-x-auto px-2 pt-2 pb-1'>
        {FILTERS.map((filter) => (
          <button
            key={filter.label}
            type='button'
            aria-pressed={kind === filter.kind}
            onClick={() => setKind(filter.kind)}
            className={cn(
              'h-7 shrink-0 cursor-pointer rounded-md px-2 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
              kind === filter.kind
                ? 'bg-accent font-semibold text-accent-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>
      {scope && (
        <div className='flex shrink-0 items-center justify-between gap-2 px-4 py-1 text-xs text-muted-foreground'>
          <span className='truncate'>
            {showAll ? 'All your sources' : `Sources in ${scope.name}`}
          </span>
          <button
            type='button'
            onClick={() => setShowAll(!showAll)}
            className='shrink-0 cursor-pointer rounded-sm text-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
          >
            {showAll ? 'Project only' : 'Show all'}
          </button>
        </div>
      )}
      <div className='max-h-56 min-h-0 flex-1 overflow-y-auto px-2 pb-2 @xl:max-h-none'>
        {rows.map((source) => (
          <SourceRow
            key={source.key}
            source={source}
            picked={usedKeys.has(source.key)}
            showDate={byDate}
            onToggle={() => onToggle(source)}
          />
        ))}
        {rows.length === 0 && (
          <p className='px-6 py-10 text-center text-sm text-muted-foreground'>
            {kind === 'graph' && loadingGraphs ? (
              'Loading graphs…'
            ) : sources.length > 0 ? (
              'No sources match'
            ) : (
              <>
                No sources yet. Add some in{' '}
                <Link to='/files' className='text-foreground underline'>
                  Sources
                </Link>
                .
              </>
            )}
          </p>
        )}
      </div>
    </section>
  )
}

export default SourceBrowser
