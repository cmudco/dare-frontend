import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

/** Shows what others shared when a link asks for it, as `?tab=shared`. */
export const useSharedTabLink = (showShared: () => void) => {
  const [params, setParams] = useSearchParams()
  const isAsked = params.get('tab') === 'shared'

  useEffect(() => {
    if (!isAsked) return
    showShared()
    setParams(
      (current) => {
        current.delete('tab')
        return current
      },
      { replace: true }
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link followed
  }, [isAsked])
}
