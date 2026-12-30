/** An address would lead out of the frame, so only links inside it work. */
const follow = (event: MouseEvent) => {
  const link = event.target instanceof Element && event.target.closest('a')
  const address = link && link.getAttribute('href')
  if (!address) return
  event.preventDefault()
  if (address.startsWith('#'))
    document
      .getElementById(decodeURIComponent(address.slice(1)))
      ?.scrollIntoView()
}

export const keepLinksInside = () => document.addEventListener('click', follow)
