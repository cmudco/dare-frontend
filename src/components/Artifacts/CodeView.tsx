import ArtifactCodeRunner from '@/components/CodeRunner/ArtifactCodeRunner'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { runnerFor } from '@/utils/codeRunner/protocol'
import { extensionFor } from '@/utils/languages'
import CodeEditor from './CodeEditor'

/** Code to read, and to run where the browser can. */
const CodeView = ({ artifact }: { artifact: LoadedArtifact }) => {
  const { content, language } = artifact
  const runner = runnerFor(language ?? '')
  return (
    <div className='flex h-full flex-col'>
      <CodeEditor
        code={content}
        extension={extensionFor(language)}
        isReadOnly
      />
      {runner && <ArtifactCodeRunner runner={runner} code={content} />}
    </div>
  )
}

export default CodeView
