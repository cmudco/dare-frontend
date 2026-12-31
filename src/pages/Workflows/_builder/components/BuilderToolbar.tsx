import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'

/**
 * The bar at the top of the canvas. It stays one row, because the panels of the
 * canvas begin right below it: where it does not fit, it scrolls sideways. It
 * begins at the left, with what costs money: the panels close at the right, and
 * a second click there must not start a run.
 */
const BuilderToolbar = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate()
  return (
    <div className='pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 p-4'>
      <Button
        variant='outline'
        size='sm'
        onClick={() => navigate('/workflows')}
        className='pointer-events-auto h-9 gap-2 bg-card/90 shadow-md backdrop-blur-xs'
      >
        <ArrowLeft className='h-4 w-4' />
        <span className='@max-6xl:sr-only'>Back to Workflows</span>
      </Button>
      <div className='pointer-events-auto flex min-w-0 items-center gap-2 overflow-x-auto rounded-lg border border-border bg-card/90 px-3 py-2 shadow-md backdrop-blur-xs *:shrink-0'>
        {children}
      </div>
    </div>
  )
}

export default BuilderToolbar
