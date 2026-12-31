import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  approveMcpServer,
  createMcpServer,
  getMcpServers,
  getMcpConnections,
} from '@/redux/asyncThunks/mcp'
import { MCPServerCard } from '@/components/MCP'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, Plus } from 'lucide-react'
import {
  MCP_SERVER_REVIEWER_ROLES,
  McpAuthType,
  McpReviewStatus,
  McpTransport,
} from '@/utils/constants/mcp'
import { toast } from '@/utils/toast'

const DEFAULT_REMOTE_FORM = {
  name: '',
  slug: '',
  description: '',
  icon: 'mcp',
  remoteUrl: '',
  authType: McpAuthType.NONE,
  oauthAuthorizeUrl: '',
  oauthTokenUrl: '',
  oauthRegistrationUrl: '',
  oauthScope: '',
  oauthClientId: '',
  credentialsHelpUrl: '',
  setupGuide: '',
}

const MCP_SERVER_MANAGER_ROLES = new Set([
  'SUPERADMIN',
  'SUPERVISOR',
  'RESEARCHER',
])

type RemoteFormKey = keyof typeof DEFAULT_REMOTE_FORM

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className='text-sm text-destructive'>{message}</p> : null

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * MCPServerList - Grid of all available MCP servers
 */
const MCPServerList = () => {
  const dispatch = useAppDispatch()
  const { servers, serversLoading, connections } = useAppSelector(
    (state) => state.mcp
  )
  const user = useAppSelector((state) => state.user.user)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [form, setForm] = useState(DEFAULT_REMOTE_FORM)
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RemoteFormKey, string>>
  >({})

  const canManageServers = Boolean(
    user?.platformRole && MCP_SERVER_MANAGER_ROLES.has(user.platformRole)
  )
  const canReviewServers = Boolean(
    user?.platformRole && MCP_SERVER_REVIEWER_ROLES.has(user.platformRole)
  )
  const isCreating = serversLoading && isCreateOpen
  const requiresOAuthDetails = form.authType === McpAuthType.OAUTH2
  const canSubmit = useMemo(
    () =>
      Boolean(form.name.trim()) &&
      Boolean(form.slug.trim()) &&
      Boolean(form.remoteUrl.trim()),
    [form.name, form.remoteUrl, form.slug]
  )

  // Fetch data on mount
  useEffect(() => {
    dispatch(getMcpServers())
    dispatch(getMcpConnections())
  }, [dispatch])

  const connectedCount = connections.filter((c) => c.hasCredentials).length

  const updateForm = (key: RemoteFormKey, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleNameChange = (value: string) => {
    setFieldErrors((prev) => ({ ...prev, name: undefined }))
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: prev.slug || slugify(value),
    }))
  }

  const handleCreateServer = async () => {
    if (!canSubmit) return

    const result = await dispatch(
      createMcpServer({
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        icon: form.icon.trim(),
        transport: McpTransport.STREAMABLE_HTTP,
        authType: form.authType,
        remoteUrl: form.remoteUrl.trim(),
        remoteHeaders: {},
        oauthAuthorizeUrl: form.oauthAuthorizeUrl.trim(),
        oauthTokenUrl: form.oauthTokenUrl.trim(),
        oauthRegistrationUrl: form.oauthRegistrationUrl.trim(),
        oauthScope: form.oauthScope.trim(),
        oauthClientId: form.oauthClientId.trim(),
        requiredCredentials:
          form.authType === McpAuthType.BEARER
            ? [
                {
                  key: 'api_key',
                  label: 'API Key / Bearer Token',
                  type: 'password',
                  required: true,
                  placeholder: 'Paste provider token',
                },
              ]
            : [],
        credentialsHelpUrl: form.credentialsHelpUrl.trim(),
        setupGuide: form.setupGuide.trim(),
        isActive: true,
      })
    )

    if (createMcpServer.fulfilled.match(result)) {
      setIsCreateOpen(false)
      setForm(DEFAULT_REMOTE_FORM)
      setFieldErrors({})
      dispatch(getMcpServers())
      toast.success(
        result.payload.reviewStatus === McpReviewStatus.PENDING
          ? `${result.payload.name} added. Others will see it once a supervisor approves it.`
          : `${result.payload.name} added to MCP servers`
      )
      return
    }

    const errors = result.payload?.fieldErrors ?? {}
    const errorKeys = Object.keys(errors)
    setFieldErrors(errors)
    if (
      !errorKeys.length ||
      errorKeys.some((key) => !(key in DEFAULT_REMOTE_FORM))
    ) {
      toast.error(result.payload?.message ?? 'Failed to add MCP server')
    }
  }

  const handleApproveServer = async (serverSlug: string) => {
    const result = await dispatch(approveMcpServer(serverSlug))
    if (approveMcpServer.fulfilled.match(result)) {
      toast.success(`${result.payload.name} is now visible to everyone`)
      return
    }
    toast.error(
      typeof result.payload === 'string'
        ? result.payload
        : 'Failed to approve MCP server'
    )
  }

  if (serversLoading && servers.length === 0) {
    return (
      <div className='flex h-64 items-center justify-center'>
        <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
      </div>
    )
  }

  return (
    <div className='space-y-6'>
      {/* Stats Summary */}
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div className='flex items-center gap-6 text-sm'>
          <div className='flex items-center gap-2'>
            <span className='text-muted-foreground'>Available:</span>
            <span className='font-semibold'>{servers.length}</span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-muted-foreground'>Connected:</span>
            <span className='font-semibold text-green-600'>
              {connectedCount}
            </span>
          </div>
        </div>

        {canManageServers && (
          <Button size='sm' onClick={() => setIsCreateOpen(true)}>
            <Plus className='mr-2 h-4 w-4' />
            Add Remote MCP
          </Button>
        )}
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>Add Remote MCP Server</DialogTitle>
            <DialogDescription>
              Add a hosted Streamable HTTP MCP server. It must be reachable on
              the public internet.
              {canReviewServers
                ? ' Everyone will see it right away.'
                : ' Only you will see it until a supervisor approves it.'}
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='mcp-name'>Name</Label>
              <Input
                id='mcp-name'
                value={form.name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder='Example Research MCP'
              />
              <FieldError message={fieldErrors.name} />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='mcp-slug'>Slug</Label>
              <Input
                id='mcp-slug'
                value={form.slug}
                onChange={(event) =>
                  updateForm('slug', slugify(event.target.value))
                }
                placeholder='example-research'
              />
              <FieldError message={fieldErrors.slug} />
            </div>
            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='mcp-remote-url'>Remote MCP URL</Label>
              <Input
                id='mcp-remote-url'
                value={form.remoteUrl}
                onChange={(event) =>
                  updateForm('remoteUrl', event.target.value)
                }
                placeholder='https://example.com/mcp'
              />
              <FieldError message={fieldErrors.remoteUrl} />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='mcp-auth-type'>Auth Type</Label>
              <Select
                value={form.authType}
                onValueChange={(value) =>
                  updateForm('authType', value as McpAuthType)
                }
              >
                <SelectTrigger id='mcp-auth-type'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={McpAuthType.NONE}>No auth</SelectItem>
                  <SelectItem value={McpAuthType.OAUTH2}>OAuth 2.0</SelectItem>
                  <SelectItem value={McpAuthType.BEARER}>
                    User bearer token
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='mcp-help-url'>Help URL</Label>
              <Input
                id='mcp-help-url'
                value={form.credentialsHelpUrl}
                onChange={(event) =>
                  updateForm('credentialsHelpUrl', event.target.value)
                }
                placeholder='https://docs.example.com/mcp'
              />
              <FieldError message={fieldErrors.credentialsHelpUrl} />
            </div>

            {requiresOAuthDetails && (
              <>
                <div className='space-y-2 sm:col-span-2'>
                  <Label htmlFor='mcp-oauth-registration'>
                    OAuth Registration URL
                  </Label>
                  <Input
                    id='mcp-oauth-registration'
                    value={form.oauthRegistrationUrl}
                    onChange={(event) =>
                      updateForm('oauthRegistrationUrl', event.target.value)
                    }
                    placeholder='https://example.com/oauth/register'
                  />
                  <FieldError message={fieldErrors.oauthRegistrationUrl} />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='mcp-oauth-authorize'>
                    OAuth Authorize URL
                  </Label>
                  <Input
                    id='mcp-oauth-authorize'
                    value={form.oauthAuthorizeUrl}
                    onChange={(event) =>
                      updateForm('oauthAuthorizeUrl', event.target.value)
                    }
                    placeholder='https://example.com/oauth/authorize'
                  />
                  <FieldError message={fieldErrors.oauthAuthorizeUrl} />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='mcp-oauth-token'>OAuth Token URL</Label>
                  <Input
                    id='mcp-oauth-token'
                    value={form.oauthTokenUrl}
                    onChange={(event) =>
                      updateForm('oauthTokenUrl', event.target.value)
                    }
                    placeholder='https://example.com/oauth/token'
                  />
                  <FieldError message={fieldErrors.oauthTokenUrl} />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='mcp-oauth-client-id'>OAuth Client ID</Label>
                  <Input
                    id='mcp-oauth-client-id'
                    value={form.oauthClientId}
                    onChange={(event) =>
                      updateForm('oauthClientId', event.target.value)
                    }
                    placeholder='Optional when dynamic registration exists'
                  />
                  <FieldError message={fieldErrors.oauthClientId} />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='mcp-oauth-scope'>OAuth Scope</Label>
                  <Input
                    id='mcp-oauth-scope'
                    value={form.oauthScope}
                    onChange={(event) =>
                      updateForm('oauthScope', event.target.value)
                    }
                    placeholder='mcp'
                  />
                </div>
              </>
            )}

            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='mcp-description'>Description</Label>
              <Textarea
                id='mcp-description'
                value={form.description}
                onChange={(event) =>
                  updateForm('description', event.target.value)
                }
                placeholder='What this MCP server lets users do'
              />
            </div>
            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='mcp-setup-guide'>Setup Guide</Label>
              <Textarea
                id='mcp-setup-guide'
                value={form.setupGuide}
                onChange={(event) =>
                  updateForm('setupGuide', event.target.value)
                }
                placeholder='Markdown instructions shown on the connection page'
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant='outline'
              onClick={() => setIsCreateOpen(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateServer}
              disabled={!canSubmit || isCreating}
            >
              {isCreating ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className='mr-2 h-4 w-4' />
                  Add Server
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Server Grid */}
      {servers.length === 0 ? (
        <div
          className='flex h-64 flex-col items-center justify-center rounded-lg border border-dashed'
          data-tour='mcp-servers'
        >
          <p className='text-muted-foreground'>No integrations available</p>
          <p className='text-sm text-muted-foreground'>
            Contact your admin to add MCP servers
          </p>
        </div>
      ) : (
        <div
          className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
          data-tour='mcp-servers'
        >
          {servers.map((server) => (
            <MCPServerCard
              key={server.slug}
              server={server}
              onApprove={canReviewServers ? handleApproveServer : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default MCPServerList
