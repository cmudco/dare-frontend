import CodeEditor from '@/components/Artifacts/CodeEditor'
import type { ViewProps } from './types'

/** Code whose language nobody named. */
const SourceView = ({ artifact }: ViewProps) => (
  <CodeEditor code={artifact.content} extension='txt' isReadOnly />
)

export default SourceView
