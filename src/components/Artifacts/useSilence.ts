import { useEffect, useState, type RefObject } from 'react'

/** Seconds in view after which a frame that has said nothing counts as stuck. */
const PATIENCE = 20

/**
 * Whether a frame has been silent for too long, and how to give it more time. A
 * browser may not draw what nobody can see, so that time does not count.
 */
export const useSilence = (
  frame: RefObject<HTMLElement>,
  isWaiting: boolean
) => {
  const [isTooLong, setIsTooLong] = useState(false)
  const isCounting = isWaiting && !isTooLong

  useEffect(() => {
    if (!isCounting || !frame.current) return
    let isInView = false
    let seconds = 0
    const observer = new IntersectionObserver((entries) => {
      isInView = entries[entries.length - 1].isIntersecting
    })
    observer.observe(frame.current)
    const clock = setInterval(() => {
      if (isInView && !document.hidden) seconds += 1
      if (seconds === PATIENCE) setIsTooLong(true)
    }, 1000)
    return () => {
      observer.disconnect()
      clearInterval(clock)
    }
  }, [frame, isCounting])

  return {
    isSilent: isWaiting && isTooLong,
    wait: () => setIsTooLong(false),
  }
}
