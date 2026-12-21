import { useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Loader2 } from 'lucide-react'
import { useAppSelector } from '@/redux/hooks'
import { McpServer } from '@/redux/types/mcp'
import { McpCatalogSlug, McpReviewStatus } from '@/utils/constants/mcp'
import { Button } from '@/components/ui/button'
import { MCPServerLogo } from './MCPServerLogo'
import { INTEGRATIONS_PATH } from '@/routes/paths'

interface MCPServerCardProps {
  server: McpServer
  /** Given only to reviewers. */
  onApprove?: (serverSlug: string) => Promise<void>
}

/**
 * MCPServerCard - Display a single MCP server as a card
 */
const MCPServerCard = ({ server, onApprove }: MCPServerCardProps) => {
  const navigate = useNavigate()
  const [isApproving, setIsApproving] = useState(false)
  const isPending = server.reviewStatus === McpReviewStatus.PENDING
  const connections = useAppSelector((state) => state.mcp.connections)
  const user = useAppSelector((state) => state.user.user)

  const connection = connections.find((c) => c.server.slug === server.slug)
  const isSyftboxCard = server.slug === McpCatalogSlug.SYFTBOX
  const isConnected =
    Boolean(connection?.hasCredentials) ||
    (isSyftboxCard && Boolean(user?.isSyftboxFileStorage))

  const handleApprove = async (event: MouseEvent) => {
    event.stopPropagation()
    if (!onApprove) return
    setIsApproving(true)
    await onApprove(server.slug)
    setIsApproving(false)
  }

  return (
    <div
      onClick={() => navigate(`${INTEGRATIONS_PATH}/${server.slug}`)}
      className='group cursor-pointer rounded-xl border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-md'
    >
      {/* Header */}
      <div className='mb-3 flex items-start justify-between'>
        <div className='flex items-center gap-3'>
          {/* Server Logo */}
          <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-muted'>
            <MCPServerLogo slug={server.slug} size={28} />
          </div>
          <div>
            <h3 className='font-semibold group-hover:text-primary'>
              {server.name}
            </h3>
            <span className='text-xs text-muted-foreground'>{server.slug}</span>
            {isPending && (
              <span className='mt-1 block w-fit rounded-full border border-dashed px-2 py-0.5 text-xs font-medium text-muted-foreground'>
                Pending review
              </span>
            )}
          </div>
        </div>

        {/* Connection Status Badge */}
        {isConnected ? (
          <span className='flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-900/50 dark:text-green-300'>
            <span className='h-1.5 w-1.5 rounded-full bg-green-500' />
            Connected
          </span>
        ) : (
          <span className='rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground'>
            Not connected
          </span>
        )}
      </div>

      {/* Description */}
      <p className='line-clamp-2 text-sm text-muted-foreground'>
        {server.description || 'No description available'}
      </p>

      {/* The submitter picks the name, so a reviewer needs the real address. */}
      {isPending && server.remoteUrl && (
        <p className='mt-3 text-xs text-muted-foreground'>
          Connects to
          <span className='block font-medium wrap-anywhere text-foreground'>
            {new URL(server.remoteUrl).host}
          </span>
        </p>
      )}

      {/* Footer */}
      <div className='mt-4 flex items-center justify-between text-xs text-muted-foreground'>
        <span>
          {server.requiredCredentials?.length || 0} credentials required
        </span>
        {isPending && onApprove ? (
          <Button
            size='sm'
            variant='outline'
            onClick={handleApprove}
            disabled={isApproving}
          >
            {isApproving ? (
              <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
            ) : (
              <Check className='mr-1.5 h-3.5 w-3.5' />
            )}
            Approve
          </Button>
        ) : (
          <span className='text-primary opacity-0 transition-opacity group-hover:opacity-100'>
            View →
          </span>
        )}
      </div>
    </div>
  )
}

export default MCPServerCard
