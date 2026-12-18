import MDEditor from '@uiw/react-md-editor'
import { useColorMode } from '@/hooks/useColorMode'
import { isHtmlContent, isPlainTextContent } from '@/utils/contentUtils'

interface PromptContentProps {
  content: string
}

/** A saved prompt's text, shown in the format it was written in. */
const PromptContent = ({ content }: PromptContentProps) => {
  const colorMode = useColorMode()

  if (isHtmlContent(content)) {
    return (
      <div
        className='prose prose-sm max-w-none wrap-anywhere dark:prose-invert [&_pre]:whitespace-pre-wrap'
        dangerouslySetInnerHTML={{ __html: content }}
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
  return (
    <div data-color-mode={colorMode}>
      <MDEditor.Markdown source={content} />
    </div>
  )
}

export default PromptContent
