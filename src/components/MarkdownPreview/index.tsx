import MDEditor from '@uiw/react-md-editor'
import rehypeSanitize from 'rehype-sanitize'
import { useColorMode } from '@/hooks/useColorMode'

interface MarkdownPreviewProps {
  source: string
}

/** Markdown someone else may have written. The library renders raw HTML inside
 * it as is, so the result is sanitized. */
const MarkdownPreview = ({ source }: MarkdownPreviewProps) => (
  <div data-color-mode={useColorMode()}>
    <MDEditor.Markdown
      source={source}
      rehypePlugins={[rehypeSanitize]}
      disableCopy
    />
  </div>
)

export default MarkdownPreview
