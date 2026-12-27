import type { Frame } from './useFrame'

interface LockedFrameProps {
  frame: Frame
  title: string
  /** A page, slides and a document fill their panel; a visual has a height. */
  height: number | '100%'
}

/** The only place where code that a model wrote may run. */
const LockedFrame = ({ frame, title, height }: LockedFrameProps) => (
  <iframe
    ref={frame.ref}
    title={title}
    sandbox='allow-scripts'
    srcDoc={frame.srcDoc}
    onLoad={frame.onLoad}
    style={{ height }}
    className='block w-full border-0'
  />
)

export default LockedFrame
