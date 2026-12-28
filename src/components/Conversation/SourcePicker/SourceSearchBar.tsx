import { ArrowDownUp, Search, Tag as TagIcon, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { Tag } from '@/redux/types/tags'
import { SOURCE_SORT_LABELS, SourceSort } from '@/utils/constants/project'

const TOOL =
  'flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
const QUIET =
  'text-muted-foreground hover:bg-accent hover:text-accent-foreground'

interface SourceSearchBarProps {
  query: string
  onQueryChange: (query: string) => void
  tags: Tag[]
  tag: Tag | null
  onTagChange: (tag: Tag | null) => void
  sort: SourceSort
  onSortChange: (sort: SourceSort) => void
}

const SourceSearchBar = ({
  query,
  onQueryChange,
  tags,
  tag,
  onTagChange,
  sort,
  onSortChange,
}: SourceSearchBarProps) => (
  <div className='flex h-12 shrink-0 items-center gap-0.5 border-b border-border pr-2 pl-4'>
    <Search className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
    <input
      autoFocus
      aria-label='Search all sources'
      placeholder='Search all sources'
      value={query}
      onChange={(event) => onQueryChange(event.target.value)}
      className='h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
    />
    {tags.length > 0 && (
      <div
        className={cn(
          'flex shrink-0 items-center rounded-md',
          tag && 'bg-accent text-accent-foreground'
        )}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={tag ? `Tag: ${tag.label}` : 'Filter by tag'}
            title='Filter by tag'
            className={cn(TOOL, !tag && QUIET)}
          >
            <TagIcon className='h-4 w-4' />
            {tag && <span className='max-w-28 truncate'>{tag.label}</span>}
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='max-h-72 overflow-y-auto'>
            {tags.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => onTagChange(item)}
              >
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {tag && (
          <button
            type='button'
            aria-label='Clear tag'
            onClick={() => onTagChange(null)}
            className={cn(TOOL, 'px-1')}
          >
            <X className='h-3.5 w-3.5' />
          </button>
        )}
      </div>
    )}
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Sort: ${SOURCE_SORT_LABELS[sort]}`}
        title={`Sort: ${SOURCE_SORT_LABELS[sort]}`}
        className={cn(TOOL, QUIET)}
      >
        <ArrowDownUp className='h-4 w-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuRadioGroup
          value={sort}
          onValueChange={(next) => onSortChange(next as SourceSort)}
        >
          {Object.values(SourceSort).map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              {SOURCE_SORT_LABELS[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
)

export default SourceSearchBar
