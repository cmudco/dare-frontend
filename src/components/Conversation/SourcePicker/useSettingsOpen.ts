import { useState } from 'react'
import { getFromLocalStorage, saveToLocalStorage } from '@/utils/localStorage'

const STORAGE_KEY = 'dare_source_picker_settings_open'

/** Search settings start open; closing them is remembered in this browser. */
export const useSettingsOpen = () => {
  const [open, setOpen] = useState(() =>
    getFromLocalStorage<boolean>(STORAGE_KEY, true)
  )
  const change = (next: boolean) => {
    setOpen(next)
    saveToLocalStorage(STORAGE_KEY, next)
  }
  return [open, change] as const
}
