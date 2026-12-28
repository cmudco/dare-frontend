import { Link } from 'react-router-dom'
import { Markdown } from '@/components/Markdown/Markdown'

/** `//` and `/\\` lead to another site. */
const IN_APP = /^\/(?![/\\])/

/** An answer can repeat what strangers wrote in something shared, so it loads nothing
 * from outside DARE and links only to its pages. */
export function AssistantMarkdown({ content }: { content: string }) {
  return (
    <div className='prose prose-sm max-w-none wrap-break-word dark:prose-invert prose-p:my-1.5 prose-ol:my-1.5 prose-ul:my-1.5 prose-li:my-0.5'>
      <Markdown
        content={content}
        textOnly
        components={{
          a: ({ href = '', children }) =>
            IN_APP.test(href) ? (
              <Link to={href} className='text-primary'>
                {children}
              </Link>
            ) : (
              <>{children}</>
            ),
        }}
      />
    </div>
  )
}
