import { McpServer } from '@/redux/types/mcp'

interface MCPServerReviewDetailsProps {
  server: McpServer
}

/** The submitter picks the name, so a reviewer decides on who added it and where it leads. */
const MCPServerReviewDetails = ({ server }: MCPServerReviewDetailsProps) => {
  const addresses = [
    { label: 'Server', url: server.remoteUrl },
    { label: 'OAuth sign-in', url: server.oauthAuthorizeUrl },
    { label: 'OAuth token', url: server.oauthTokenUrl },
    { label: 'OAuth registration', url: server.oauthRegistrationUrl },
    { label: 'Credentials help', url: server.credentialsHelpUrl },
  ].filter(({ url }) => url)

  return (
    <dl className='mt-3 space-y-2 border-t pt-3 text-xs text-muted-foreground'>
      <div>
        <dt>Submitted by</dt>
        <dd className='wrap-anywhere'>
          {server.createdBy ? (
            <>
              <span className='font-medium text-foreground'>
                {server.createdBy.name}
              </span>{' '}
              {server.createdBy.email}
            </>
          ) : (
            'Not recorded'
          )}
        </dd>
      </div>
      {addresses.map(({ label, url }) => {
        const { protocol, host, pathname, search } = new URL(url)
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd className='wrap-anywhere'>
              {protocol}//
              <span className='font-medium text-foreground'>{host}</span>
              {pathname}
              {search}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export default MCPServerReviewDetails
