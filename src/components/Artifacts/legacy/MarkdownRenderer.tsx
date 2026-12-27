import { Markdown } from '@/components/Markdown/Markdown'
import type { ViewerProps } from './types'

const MarkdownRenderer = ({ artifact }: ViewerProps) => (
  <div className='h-full min-w-0 overflow-auto p-4 sm:p-6'>
    <div className='prose prose-sm max-w-none break-words dark:prose-invert prose-table:block prose-table:overflow-x-auto'>
      <Markdown content={artifact.content} />
    </div>
  </div>
)

export default MarkdownRenderer
