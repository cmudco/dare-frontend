import { useEffect } from 'react'
import { selectHasUnsaved } from '@/redux/artifactSlice'
import { useAppSelector } from '@/redux/hooks'

/** Typed text lasts as long as the tab, so the browser asks before it goes. */
export const useAskBeforeUnload = () => {
  const hasUnsaved = useAppSelector(selectHasUnsaved)

  useEffect(() => {
    if (!hasUnsaved) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [hasUnsaved])
}
