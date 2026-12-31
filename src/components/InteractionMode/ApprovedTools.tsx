import { X } from 'lucide-react'
import {
  getToolPresentation,
  getToolSourceLabel,
  splitToolName,
} from '@/utils/toolActivityPresentation'

interface ApprovedToolsProps {
  toolNames: string[]
  onRemove: (toolName: string) => void
}

/** Tools the user stopped being asked about in this chat. */
export const ApprovedTools = ({ toolNames, onRemove }: ApprovedToolsProps) => (
  <div>
    <p className='text-xs font-medium text-foreground'>
      Always approved in this chat
    </p>
    <ul className='mt-1 space-y-0.5'>
      {toolNames.map((toolName) => {
        const { title } = getToolPresentation(toolName)
        const source = getToolSourceLabel(splitToolName(toolName).serverSlug)
        return (
          <li
            key={toolName}
            className='flex items-center justify-between gap-2 text-xs text-muted-foreground'
          >
            <span className='truncate'>
              {title} · {source}
            </span>
            <button
              type='button'
              onClick={() => onRemove(toolName)}
              aria-label={`Ask again before ${title}`}
              title='Ask again'
              className='cursor-pointer rounded p-1 hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
            >
              <X className='h-3 w-3' />
            </button>
          </li>
        )
      })}
    </ul>
  </div>
)
