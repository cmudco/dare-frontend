import type { ViewerProps } from './types'

/** The image keeps its proportions, fits the space and lies in its middle. */
const PAGE = `<!doctype html><meta charset="utf-8">
<style>
  html, body { margin: 0; height: 100% }
  body { display: grid; place-items: center; background: #fff }
  svg { max-width: 100%; max-height: 100%; height: auto }
</style>`

const SvgRenderer = ({ artifact }: ViewerProps) => (
  <iframe
    title={artifact.title || 'SVG figure'}
    srcDoc={PAGE + artifact.content}
    sandbox=''
    className='h-full min-h-[320px] w-full rounded-lg border border-border bg-white'
  />
)

export default SvgRenderer
