import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { completeMcpOAuthAPI } from '@/api/mcp'
import { Button } from '@/components/ui/button'
import type { CompleteMcpOAuthResponse } from '@/redux/types/mcp'
import { INTEGRATIONS_PATH } from '@/routes/paths'

const NOT_CONNECTED =
  'The integration could not be connected. Please try again.'

/**
 * Where a service's sign-in page sends the user back to.
 *
 * It carries the service's answer, which is exchanged here and not by the link
 * itself: only then does DARE know that the person who signed in to the service is
 * the one who started the connection. The route lives OUTSIDE the `enableMcp` gate,
 * because that flag is still false while it loads right after the redirect.
 */
const MCPConnectionResult = () => {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [connected, setConnected] = useState<CompleteMcpOAuthResponse>()
  const [problem, setProblem] = useState('')
  const isSent = useRef(false)

  useEffect(() => {
    if (isSent.current) return
    isSent.current = true
    const code = params.get('code')
    const state = params.get('state')
    // The code works once, so it has no place in the history or a bookmark.
    setParams({}, { replace: true })
    if (!code || !state) {
      setProblem(NOT_CONNECTED)
      return
    }
    completeMcpOAuthAPI({ code, state })
      .then(setConnected)
      .catch((error: Error) => setProblem(error.message || NOT_CONNECTED))
  }, [params, setParams])

  if (!connected && !problem)
    return (
      <div
        role='status'
        className='flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground'
      >
        <Loader2 className='h-5 w-5 animate-spin' />
        Finishing the connection…
      </div>
    )

  return (
    <div className='flex min-h-[60vh] items-center justify-center p-6'>
      <div className='flex max-w-md flex-col items-center rounded-xl border border-border bg-card p-8 text-center'>
        <div className='mb-4 rounded-full bg-muted p-3'>
          {connected ? (
            <CheckCircle2 className='h-8 w-8 text-primary' />
          ) : (
            <XCircle className='h-8 w-8 text-destructive' />
          )}
        </div>
        <h1 className='text-lg font-semibold text-foreground'>
          {connected ? 'Connection successful' : 'Connection failed'}
        </h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          {connected ? `Connected ${connected.name}` : problem}
        </p>

        <div className='mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center'>
          {connected ? (
            <Button
              onClick={() =>
                navigate(`${INTEGRATIONS_PATH}/${connected.server}`)
              }
            >
              View integration
            </Button>
          ) : (
            <Button onClick={() => navigate(INTEGRATIONS_PATH)}>
              Try again
            </Button>
          )}
          <Button variant='outline' onClick={() => navigate(INTEGRATIONS_PATH)}>
            Back to integrations
          </Button>
        </div>
      </div>
    </div>
  )
}

export default MCPConnectionResult
