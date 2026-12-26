import { useNavigate } from 'react-router-dom'

/** Opens a page of the app in place, and any other address in a new tab. */
export const useOpenLink = () => {
  const navigate = useNavigate()
  return (link: string) => {
    if (link.startsWith('/')) navigate(link)
    else window.open(link, '_blank', 'noopener,noreferrer')
  }
}
