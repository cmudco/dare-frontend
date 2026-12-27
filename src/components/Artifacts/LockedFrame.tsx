import { Skeleton } from '@/components/ui/skeleton'
import Notice from './Notice'
import type { Frame } from './useFrame'

interface LockedFrameProps {
  frame: Frame
  title: string
  /** A page, slides and a document fill their panel; a visual has a height. */
  height: number | '100%'
}

/** What lies over a frame until it has drawn. */
const Cover = ({ frame }: { frame: Frame }) =>
  frame.isSilent ? (
    <Notice
      text='This is taking too long to load.'
      onRetry={frame.drawAgain}
      className='absolute inset-0 justify-center bg-card'
    />
  ) : (
    <Skeleton className='absolute inset-x-4 inset-y-2' />
  )

/** The only place where code that a model wrote may run. */
const LockedFrame = ({ frame, title, height }: LockedFrameProps) => (
  <div aria-busy={!frame.isDrawn} style={{ height }} className='relative'>
    <iframe
      ref={frame.ref}
      title={title}
      sandbox='allow-scripts'
      srcDoc={frame.srcDoc}
      className='block size-full border-0'
    />
    {!frame.isDrawn && <Cover frame={frame} />}
  </div>
)

export default LockedFrame
