import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import ArtifactCodeRunner from '@/components/CodeRunner/ArtifactCodeRunner'
import { runnerFor } from '@/utils/codeRunner/protocol'
import type { ViewerProps } from './types'

const CodeRenderer = ({ artifact: { content, language } }: ViewerProps) => {
  const runner = runnerFor(language ?? '')
  return (
    <div className='flex h-full flex-col'>
      <div className='min-h-0 min-w-0 flex-1 overflow-auto p-4'>
        <SyntaxHighlighter
          language={language ?? 'text'}
          style={oneDark}
          customStyle={{
            margin: 0,
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            height: '100%',
          }}
          showLineNumbers
        >
          {content}
        </SyntaxHighlighter>
      </div>
      {runner && <ArtifactCodeRunner runner={runner} code={content} />}
    </div>
  )
}

export default CodeRenderer
