import { useSyncExternalStore } from 'react'
import { selectOpenArtifact } from '@/redux/artifactSlice'
import { useAppSelector } from '@/redux/hooks'
import { PANEL_FITS_BESIDE } from '@/utils/constants/artifact'

const watchWidth = (onChange: () => void) => {
  const query = window.matchMedia(PANEL_FITS_BESIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** For what lies beside the panel. */
export const useBesidePanel = () => {
  const isOpen = useAppSelector(selectOpenArtifact) !== null
  const isFullScreen = useAppSelector((state) => state.artifact.isFullScreen)
  const isWide = useSyncExternalStore(
    watchWidth,
    () => window.matchMedia(PANEL_FITS_BESIDE).matches
  )
  const isCovered = isOpen && (isFullScreen || !isWide)
  return {
    isOpen,
    isCovered,
    /** Props that keep mouse and keyboard away from what is covered. */
    whileCovered: isCovered ? { inert: '' } : undefined,
  }
}
