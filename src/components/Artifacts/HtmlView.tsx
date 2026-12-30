import type { LoadedArtifact } from '@/redux/types/artifact'

interface HtmlViewProps {
  artifact: Pick<LoadedArtifact, 'title' | 'content'>
}

/**
 * A web page or an SVG that a model wrote as a code block. It runs outside the
 * locked frame, because many load parts from the network.
 */
const HtmlView = ({ artifact }: HtmlViewProps) => (
  <iframe
    title={artifact.title}
    srcDoc={artifact.content}
    sandbox='allow-scripts'
    className='h-full w-full rounded-lg border border-border bg-white'
  />
)

export default HtmlView
