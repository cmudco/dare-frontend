import type { ViewerProps } from './types'

/**
 * Web pages from html blocks in a reply, old and new. They run outside the locked
 * frame, because many load parts from the network.
 */
const HtmlRenderer = ({ artifact }: ViewerProps) => (
  <iframe
    title={artifact.title || 'HTML artifact'}
    srcDoc={artifact.content}
    sandbox='allow-scripts'
    className='h-full min-h-[360px] w-full rounded-lg border border-border bg-white'
  />
)

export default HtmlRenderer
