import { useCallback, useState, type FocusEvent } from 'react'

/** Whether the user is on something that would otherwise go away by itself, with the
 * pointer or the keyboard. `release` is for when what they were on is removed: no
 * leave or blur event tells of that. */
export const useHold = () => {
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const release = useCallback(() => {
    setIsHovered(false)
    setIsFocused(false)
  }, [])

  return {
    isHeld: isHovered || isFocused,
    release,
    holdProps: {
      onMouseEnter: () => setIsHovered(true),
      onMouseLeave: () => setIsHovered(false),
      onFocus: () => setIsFocused(true),
      onBlur: ({ currentTarget, relatedTarget }: FocusEvent) =>
        setIsFocused(currentTarget.contains(relatedTarget)),
    },
  }
}
