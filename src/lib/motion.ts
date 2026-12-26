// Shared control motion: thin ticks on confirmations and four drawn accents.
// Positions are viewport coordinates. Every effect is skipped under reduced motion.
// Speed lines and glint are adapted from Sakuga VFX core.js (MIT, Copyright (c) 2026 Justin Finkelman).

const LAYER_CLASS = 'pointer-events-none fixed inset-0 z-1001'

const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeIn = (t: number) => t ** 3
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const between = (min: number, max: number) => min + Math.random() * (max - min)
const themeColor = (token: string) =>
  getComputedStyle(document.body).getPropertyValue(token).trim()

export const motionAllowed = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface TickOptions {
  /** Direction the ticks fly, in radians (0 is right, -PI/2 is up). */
  direction?: number
  spread?: number
  length?: number
  distance?: number
}

let tickLayer: HTMLDivElement | null = null

/** Three thin DARE-red marks that fly off a point. */
export function ticks(
  x: number,
  y: number,
  {
    direction = -Math.PI / 4,
    spread = 1.1,
    length = 8,
    distance = 12,
  }: TickOptions = {}
) {
  if (!motionAllowed()) return
  if (!tickLayer) {
    tickLayer = document.createElement('div')
    tickLayer.className = LAYER_CLASS
    tickLayer.setAttribute('aria-hidden', 'true')
    document.body.append(tickLayer)
  }
  for (const offset of [-0.5, 0, 0.5]) {
    const degrees = ((direction + offset * spread) * 180) / Math.PI + 90
    const tick = document.createElement('i')
    tick.className = 'absolute w-0.5 rounded-full bg-dare'
    tick.style.cssText = `left:${x}px;top:${y}px;height:${length}px`
    const at = (travel: number, stretch: number) =>
      `translate(-50%,-50%) rotate(${degrees}deg) translateY(${-travel}px) scaleY(${stretch})`
    tickLayer.append(tick)
    tick.animate(
      [
        { transform: at(distance * 0.5, 0.3), opacity: 1 },
        { transform: at(distance, 1), opacity: 1, offset: 0.45 },
        { transform: at(distance * 1.6, 0), opacity: 0 },
      ],
      { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }
    ).onfinish = () => tick.remove()
  }
}

type DrawAccent = (
  ctx: CanvasRenderingContext2D,
  progress: number,
  age: number
) => void

interface Accent {
  /** In seconds; below zero while the accent waits for its start. */
  age: number
  life: number
  draw: DrawAccent
  onEnd?: () => void
}

interface AccentLayer {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  ratio: number
}

let accentLayer: AccentLayer | null = null
let accents: Accent[] = []
let frame = 0
let lastFrame = 0

function sizeAccentLayer(layer: AccentLayer) {
  layer.ratio = Math.min(2.5, window.devicePixelRatio)
  layer.canvas.width = window.innerWidth * layer.ratio
  layer.canvas.height = window.innerHeight * layer.ratio
}

function getAccentLayer() {
  if (accentLayer) return accentLayer
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  canvas.className = `${LAYER_CLASS} h-screen w-screen`
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  const layer: AccentLayer = { canvas, ctx, ratio: 1 }
  sizeAccentLayer(layer)
  window.addEventListener('resize', () => sizeAccentLayer(layer))
  accentLayer = layer
  return layer
}

function renderAccents(layer: AccentLayer, now: number) {
  // A frame's timestamp can be earlier than the moment an accent was added.
  const elapsed = Math.min(0.034, Math.max(0, (now - lastFrame) / 1000))
  lastFrame = now
  const { ctx, ratio } = layer
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  ctx.lineJoin = ctx.lineCap = 'round'
  const ended: Accent[] = []
  accents = accents.filter((accent) => {
    accent.age += elapsed
    if (accent.age >= accent.life) ended.push(accent)
    return accent.age < accent.life
  })
  for (const accent of accents) {
    if (accent.age < 0) continue
    ctx.save()
    accent.draw(ctx, accent.age / accent.life, accent.age)
    ctx.restore()
  }
  for (const { onEnd } of ended) onEnd?.()
  frame = accents.length
    ? requestAnimationFrame((time) => renderAccents(layer, time))
    : 0
}

function addAccent(
  life: number,
  draw: DrawAccent,
  { delay = 0, onEnd }: { delay?: number; onEnd?: () => void } = {}
) {
  if (!motionAllowed()) return
  const layer = getAccentLayer()
  if (!layer) return
  accents.push({ age: -delay, life, draw, onEnd })
  if (!frame) {
    lastFrame = performance.now()
    frame = requestAnimationFrame((time) => renderAccents(layer, time))
  }
}

interface SpeedLineOptions {
  count?: number
  /** Direction the lines shoot, in radians (0 is right, PI is left). */
  direction?: number
  length?: number
  spread?: number
  life?: number
}

/** Strokes that shoot out one way and thin away. */
export function speedLines(
  x: number,
  y: number,
  {
    count = 6,
    direction = Math.PI,
    length = 44,
    spread = 12,
    life = 0.3,
  }: SpeedLineOptions = {}
) {
  const color = themeColor('--foreground')
  const cos = Math.cos(direction)
  const sin = Math.sin(direction)
  for (let i = 0; i < count; i++) {
    const side = between(-spread, spread)
    const reach = length * between(0.5, 1.3)
    const delay = between(0, 0.25)
    const width = between(1, 2.6)
    const startX = x - sin * side
    const startY = y + cos * side
    addAccent(life, (ctx, progress) => {
      const local = clamp01((progress - delay) / (1 - delay))
      if (local <= 0) return
      const head = reach * (0.2 + easeOut(local) * 1.2)
      const tail = reach * easeIn(local) * 1.4
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.7
      ctx.lineWidth = width * (1 - easeIn(local))
      ctx.beginPath()
      ctx.moveTo(startX + cos * tail, startY + sin * tail)
      ctx.lineTo(startX + cos * head, startY + sin * head)
      ctx.stroke()
    })
  }
}

/** A four-point sparkle that opens and closes. */
export function glint(x: number, y: number, radius = 6) {
  const fill = themeColor('--primary-foreground')
  const edge = themeColor('--dare')
  addAccent(0.6, (ctx, progress, age) => {
    const size = radius * Math.sin(progress * Math.PI) ** 0.6
    const waist = size * 0.16
    const star = new Path2D()
    star.moveTo(0, -size)
    star.quadraticCurveTo(waist, -waist, size * 0.7, 0)
    star.quadraticCurveTo(waist, waist, 0, size)
    star.quadraticCurveTo(-waist, waist, -size * 0.7, 0)
    star.quadraticCurveTo(-waist, -waist, 0, -size)
    ctx.translate(x, y)
    ctx.rotate(Math.sin(age * 3) * 0.2)
    ctx.fillStyle = fill
    ctx.fill(star)
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.stroke(star)
  })
}

interface RingOptions {
  /** Radius the ring starts from. */
  radius: number
  reach?: number
  delay?: number
}

/** A circle that spreads from a round control and thins away. */
export function ring(
  x: number,
  y: number,
  { radius, reach = 20, delay = 0 }: RingOptions
) {
  const color = themeColor('--dare')
  addAccent(
    0.6,
    (ctx, progress) => {
      ctx.strokeStyle = color
      ctx.globalAlpha = 1 - easeIn(progress)
      ctx.lineWidth = 3.5 * (1 - progress) ** 1.5
      ctx.beginPath()
      ctx.arc(x, y, radius + reach * easeOut(progress), 0, Math.PI * 2)
      ctx.stroke()
    },
    { delay }
  )
}

interface Point {
  x: number
  y: number
}

// How far the comet's tail trails its head, as a share of the flight.
const COMET_TAIL = 0.2
const COMET_STEPS = 18
const COMET_RADIUS = 4.5

/** A comet that swings out sideways and drops onto its target, ever faster. */
export function comet(from: Point, to: Point, onLand: () => void) {
  const color = themeColor('--dare')
  const bend = { x: to.x, y: from.y }
  /** Position on the arc, and the direction square to it. */
  const at = (time: number) => {
    const t = clamp01(time) ** 1.9
    const rest = 1 - t
    const along = (a: number, b: number, c: number) =>
      rest * rest * a + 2 * rest * t * b + t * t * c
    const slope = (a: number, b: number, c: number) =>
      rest * (b - a) + t * (c - b)
    const dx = slope(from.x, bend.x, to.x)
    const dy = slope(from.y, bend.y, to.y)
    const size = Math.hypot(dx, dy)
    return {
      x: along(from.x, bend.x, to.x),
      y: along(from.y, bend.y, to.y),
      sideX: -dy / size,
      sideY: dx / size,
    }
  }
  addAccent(
    0.65,
    (ctx, progress) => {
      const spine = Array.from({ length: COMET_STEPS + 1 }, (_, step) => ({
        ...at(progress - (COMET_TAIL * step) / COMET_STEPS),
        half: COMET_RADIUS * (1 - step / COMET_STEPS),
      }))
      const [head] = spine
      const edge = (side: 1 | -1) =>
        spine.map(
          ({ x, y, sideX, sideY, half }) =>
            [x + sideX * half * side, y + sideY * half * side] as const
        )
      ctx.fillStyle = color
      ctx.beginPath()
      for (const [x, y] of [...edge(1), ...edge(-1).reverse()]) ctx.lineTo(x, y)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(head.x, head.y, COMET_RADIUS, 0, Math.PI * 2)
      ctx.fill()
    },
    { onEnd: onLand }
  )
}
