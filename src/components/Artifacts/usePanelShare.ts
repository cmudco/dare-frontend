import { useState } from 'react'
import { getFromLocalStorage, saveToLocalStorage } from '@/utils/localStorage'

const STORAGE_KEY = 'artifact_panel_share'
const USUAL = 53
export const LEAST_SHARE = 25
export const MOST_SHARE = 75

/** How much of the width the panel takes, in percent, kept in this browser. */
export const usePanelShare = () => {
  const [share, setShare] = useState(() =>
    getFromLocalStorage<number>(STORAGE_KEY, USUAL)
  )

  const changeShare = (wanted: number) => {
    const next = Math.min(Math.max(wanted, LEAST_SHARE), MOST_SHARE)
    setShare(next)
    saveToLocalStorage(STORAGE_KEY, next)
  }

  return [share, changeShare] as const
}
