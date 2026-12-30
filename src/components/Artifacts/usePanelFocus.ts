import { useEffect, useRef, type RefObject } from 'react'

/** Whatever opens the panel names it in `aria-controls`. */
export const PANEL_ID = 'artifact-panel'

/**
 * Who presses a card is led into the panel, and back when it closes. What opens
 * by itself leaves the reader where they are.
 */
export const usePanelFocus = (
  panel: RefObject<HTMLElement>,
  artifactId: number,
  isEditing: boolean
) => {
  const cameFrom = useRef(document.activeElement)
  const wasEditing = useRef(isEditing)

  useEffect(() => {
    const pressed = document.activeElement
    if (pressed?.getAttribute('aria-controls') !== PANEL_ID) return
    cameFrom.current = pressed
    panel.current?.focus()
  }, [panel, artifactId])

  // The button that was pressed to edit, cancel or save is gone by now.
  useEffect(() => {
    if (wasEditing.current !== isEditing) panel.current?.focus()
    wasEditing.current = isEditing
  }, [panel, isEditing])

  useEffect(
    () => () => {
      const isLost = document.activeElement === document.body
      const { current } = cameFrom
      // The card may be far from where the reader is by now.
      if (isLost && current instanceof HTMLElement)
        current.focus({ preventScroll: true })
    },
    []
  )
}
