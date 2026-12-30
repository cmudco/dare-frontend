import { config } from '@/config/environment'

const withoutTrailingSlash = (url?: string | null) => url?.replace(/\/+$/, '')

/** The link's `callbackurl` only says which app sent the person; the address is ours. */
export const loginUrlAfterEmailLink = (
  searchParams: URLSearchParams
): string => {
  const socraticBooksUrl = withoutTrailingSlash(config.socraticBooksUrl)
  const callbackUrl = withoutTrailingSlash(searchParams.get('callbackurl'))
  return socraticBooksUrl && callbackUrl === socraticBooksUrl
    ? `${socraticBooksUrl}/login`
    : '/login'
}
