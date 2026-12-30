import MarkdownPreview from '@/components/MarkdownPreview'
import {
  isHtmlContent,
  isPlainTextContent,
  sanitizePromptHtml,
} from '@/utils/contentUtils'

interface PromptContentProps {
  content: string
}

/** A saved prompt's text, shown in the format it was written in. */
const PromptContent = ({ content }: PromptContentProps) => {
  if (isHtmlContent(content)) {
    return (
      <div
        className='prose prose-sm max-w-none wrap-anywhere dark:prose-invert [&_pre]:whitespace-pre-wrap'
        dangerouslySetInnerHTML={{ __html: sanitizePromptHtml(content) }}
      />
    )
  }
  if (isPlainTextContent(content)) {
    return (
      <pre className='font-mono text-sm break-all whitespace-pre-wrap text-foreground'>
        {content}
      </pre>
    )
  }
  return <MarkdownPreview source={content} />
}

export default PromptContent
