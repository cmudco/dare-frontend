// How the Ask DARE button moves when something reaches it. `translate` and `scale` are
// animated on their own, so its press effect keeps working underneath.
import { comet, motionAllowed, ring, ticks } from './motion'

export const HUB_BUTTON_ID = 'ask-dare-button'

// Clear of the button's edge, so the ring never paints over it.
const RING_GAP = 3

const centerOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2, radius: width / 2 }
}

/** News arrived: the button crouches, hops, and sends out a ring as it lands. */
export function hopHub(button: HTMLElement) {
  if (!motionAllowed()) return
  const { x, y, radius } = centerOf(button)
  button.animate(
    [
      { translate: '0 0', scale: '1 1', easing: 'ease-out' },
      {
        translate: '0 3px',
        scale: '1.12 0.84',
        offset: 0.17,
        easing: 'cubic-bezier(0.15, 0.8, 0.35, 1)',
      },
      {
        translate: '0 -12px',
        scale: '0.94 1.08',
        offset: 0.44,
        easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)',
      },
      {
        translate: '0 0',
        scale: '1.12 0.86',
        offset: 0.64,
        easing: 'ease-out',
      },
      {
        translate: '0 -2px',
        scale: '0.98 1.03',
        offset: 0.82,
        easing: 'ease-in-out',
      },
      { translate: '0 0', scale: '1 1' },
    ],
    { duration: 700 }
  )
  // The count sits on the button's shoulder; ticks fly off it at the top of the hop.
  setTimeout(
    () => ticks(x + radius * 0.75, y - radius * 0.75 - 12, { distance: 16 }),
    360
  )
  ring(x, y, { radius: radius + RING_GAP, delay: 0.44 })
  ring(x, y, { radius: radius + RING_GAP, reach: 34, delay: 0.54 })
}

/** The button takes the hit from above and springs back. */
function catchComet(button: HTMLElement) {
  const { x, y, radius } = centerOf(button)
  button.animate(
    [
      { translate: '0 0', scale: '1 1', easing: 'ease-out' },
      {
        translate: '0 7px',
        scale: '1.1 0.84',
        offset: 0.16,
        easing: 'ease-in-out',
      },
      {
        translate: '0 -5px',
        scale: '0.96 1.07',
        offset: 0.45,
        easing: 'ease-in-out',
      },
      {
        translate: '0 1px',
        scale: '1.02 0.98',
        offset: 0.72,
        easing: 'ease-in-out',
      },
      { translate: '0 0', scale: '1 1' },
    ],
    { duration: 520 }
  )
  ring(x, y, { radius: radius + RING_GAP })
}

/** Shows where a pop-up went: from its icon it drops into the button. */
export function sendToHub(icon: Element) {
  const button = document.getElementById(HUB_BUTTON_ID)
  if (!button?.checkVisibility({ visibilityProperty: true })) return
  comet(centerOf(icon), centerOf(button), () => {
    if (button.isConnected) catchComet(button)
  })
}
