import { useEffect } from 'react'
import { PANEL_ID } from './usePanelFocus'

const CLICKS = ['mousedown', 'click', 'dblclick'] as const

/**
 * The first click of a double click may close the panel. The next ones would
 * press what comes up in its place, such as a button that costs money, so they
 * end here.
 */
export const useStrayClicks = () =>
  useEffect(() => {
    let beganInPanel = false
    const stopStray = (event: MouseEvent) => {
      const { target, detail } = event
      const isInPanel =
        target instanceof Element && target.closest(`#${PANEL_ID}`) !== null
      if (detail < 2) beganInPanel = isInPanel
      else if (beganInPanel && !isInPanel) {
        event.stopPropagation()
        event.preventDefault()
      }
    }
    CLICKS.forEach((type) => window.addEventListener(type, stopStray, true))
    return () =>
      CLICKS.forEach((type) =>
        window.removeEventListener(type, stopStray, true)
      )
  }, [])
