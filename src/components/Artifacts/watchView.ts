/** Tells when an element comes into view, or that near it, and when it leaves. */
export const watchView = (
  element: Element,
  hear: (isInView: boolean) => void,
  distance = '0px'
) => {
  // The first margin counts for the window, the second for what scrolls in it.
  const near: IntersectionObserverInit & { scrollMargin: string } = {
    rootMargin: distance,
    scrollMargin: distance,
  }
  const observer = new IntersectionObserver((entries) => {
    hear(entries[entries.length - 1].isIntersecting)
  }, near)
  observer.observe(element)
  return () => observer.disconnect()
}
