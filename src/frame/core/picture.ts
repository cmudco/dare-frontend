import { element, svgElement } from './element'
import { onRequest, tell } from './messages'
import { finishWork } from './run'
import { redrawAll } from './theme'

/** Pixels of the picture for one of the page, at most. */
const SHARPEST = 2
/** No canvas can be longer. */
const LONGEST = 65_535
const root = document.documentElement

const loadImage = async (url: string) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

const takeAttributes = (from: Element, to: Element) => {
  for (const { name, value } of from.attributes) to.setAttribute(name, value)
}

/** A canvas shows nothing where no script runs. */
const stillOf = (canvas: HTMLCanvasElement) => {
  const still = element('img')
  takeAttributes(canvas, still)
  const { width, height } = getComputedStyle(canvas)
  Object.assign(still.style, { width, height })
  still.src = canvas.toDataURL()
  return still
}

/** The elements of a kind in the page, each with its copy. */
const pairs = <Tag extends keyof HTMLElementTagNameMap>(
  copy: Element,
  tag: Tag
) => {
  const copies = copy.querySelectorAll(tag)
  return [...root.querySelectorAll(tag)].map(
    (shown, index) => [shown, copies[index]] as const
  )
}

const canBeSeen = (element: Element) =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true })

/** Where an element is, and each line of the text right in it. */
const boxesOf = (element: Element) => {
  const range = document.createRange()
  const lines = [...element.childNodes]
    .filter((node) => node instanceof Text)
    .flatMap((text) => {
      range.selectNode(text)
      return [...range.getClientRects()]
    })
  return [...element.getClientRects(), ...lines].map((box) => ({
    element,
    box,
  }))
}

/** What each table hides at its side, if nothing else stands there. */
const findOverhangs = () => {
  const elements = [document.body, ...document.body.querySelectorAll('*')]
  const boxes = elements.filter(canBeSeen).flatMap(boxesOf)
  const overhangOf = (table: HTMLTableElement) => {
    const hidden = table.scrollWidth - table.clientWidth
    const { top, right, bottom } = table.getBoundingClientRect()
    const isTaken = boxes.some(
      ({ element, box }) =>
        box.left >= right &&
        box.left < right + hidden &&
        box.top < bottom &&
        box.bottom > top &&
        !table.contains(element)
    )
    return isTaken ? 0 : hidden
  }
  const tables = [...document.querySelectorAll('table')]
  return new Map(tables.map((table) => [table, overhangOf(table)]))
}

/** An image cannot scroll, and starts all animations anew. */
const STILL = `html, body {
  overflow: visible !important;
}
*, ::before, ::after {
  animation-duration: 0s !important;
  animation-delay: 0s !important;
}`

const XML_NAME = /^[a-z_][\w.-]*$/i

/** HTML takes names such as @click, which no image can be read with. */
const dropOddNames = (copy: Element) => {
  for (const copied of [copy, ...copy.querySelectorAll('*')]) {
    for (const { name, namespaceURI } of [...copied.attributes]) {
      if (!namespaceURI && !XML_NAME.test(name)) copied.removeAttribute(name)
    }
  }
}

/** The page as markup that also says what was typed, chosen and painted. */
const copyPage = (overhangs: Map<Element, number>) => {
  const copy = document.importNode(root, true)
  for (const [shown, copied] of pairs(copy, 'input')) {
    copied.defaultValue = shown.value
    copied.defaultChecked = shown.checked
  }
  for (const [shown, copied] of pairs(copy, 'textarea')) {
    copied.defaultValue = shown.value
  }
  for (const [shown, copied] of pairs(copy, 'option')) {
    copied.defaultSelected = shown.selected
  }
  for (const [shown, copied] of pairs(copy, 'table')) {
    if (overhangs.get(shown)) copied.style.overflow = 'visible'
  }
  for (const [shown, copied] of pairs(copy, 'canvas')) {
    copied.replaceWith(stillOf(shown))
  }
  dropOddNames(copy)
  copy.append(element('style', { textContent: STILL }))
  return copy
}

/** An SVG image of the frame's size, with the page in it. */
const asSvg = (page: HTMLElement) => {
  const size = { width: `${root.clientWidth}`, height: `${root.clientHeight}` }
  const svg = svgElement('svg', size, svgElement('foreignObject', size, page))
  // Here svg is the :root that has the theme and the size of 1rem.
  takeAttributes(page, svg)
  svg.style.fontSize = getComputedStyle(root).fontSize
  const markup = new XMLSerializer().serializeToString(svg)
  // Dashes in a comment are fine in HTML, but not in an image.
  return markup.replace(/<!--[^]*?-->/g, '')
}

/** WebKit would leave some elements behind if the image moved the page. */
const movedBy = (svg: string, left: number, top: number) => {
  const style = `html { transform: translate(${-left}px, ${-top}px) !important }`
  return svg.replace(/<\/svg>$/, `<style>${style}</style></svg>`)
}

const dataUrlOf = async (url: string) => {
  const image = await loadImage(url)
  const { naturalWidth: width, naturalHeight: height } = image
  const canvas = element('canvas', { width, height })
  canvas.getContext('2d')?.drawImage(image, 0, 0)
  return canvas.toDataURL()
}

const BLOB_URL = /blob:null\/[\w-]+/g

/** An image loads no others, so theirs are written into it. */
const embedImages = async (svg: string) => {
  const urls = [...new Set(svg.match(BLOB_URL))]
  const images = await Promise.all(urls.map(dataUrlOf))
  return svg.replace(BLOB_URL, (url) => images[urls.indexOf(url)])
}

const contentSize = (overhangs: number[]) => {
  const { scrollWidth, clientHeight, offsetHeight } = root
  // A page can leave the scrolling to its body.
  const scrollHeight = Math.max(root.scrollHeight, document.body.scrollHeight)
  return {
    width: scrollWidth + Math.max(0, ...overhangs),
    height: scrollHeight > clientHeight ? scrollHeight : offsetHeight,
  }
}

const steps = (length: number, step: number) =>
  Array.from({ length: Math.ceil(length / step) }, (_, index) => index * step)

const takePicture = async () => {
  // A redrawn chart does not move, so none is caught halfway.
  redrawAll()
  await finishWork()
  await window.dareFrame.preview
  const overhangs = findOverhangs()
  const { width, height } = contentSize([...overhangs.values()])
  const svg = await embedImages(asSvg(copyPage(overhangs)))

  const scale = Math.min(SHARPEST, LONGEST / Math.max(width, height))
  const canvas = new OffscreenCanvas(width * scale, height * scale)
  const context = canvas.getContext('2d')!
  context.scale(scale, scale)
  context.fillStyle = getComputedStyle(document.body).backgroundColor
  context.fillRect(0, 0, width, height)
  // In one image of the whole page, 100vh would be as high as the page.
  for (const top of steps(height, root.clientHeight)) {
    for (const left of steps(width, root.clientWidth)) {
      const image = encodeURIComponent(movedBy(svg, left, top))
      const url = `data:image/svg+xml,${image}`
      context.drawImage(await loadImage(url), left, top)
    }
  }
  return (await canvas.convertToBlob()).arrayBuffer()
}

export const answerPictureRequests = () =>
  onRequest(async ({ type }) => {
    if (type !== 'dare:take-picture') return
    try {
      const bytes = await takePicture()
      tell({ type: 'dare:picture', bytes }, [bytes])
    } catch (error) {
      console.error(error)
      tell({ type: 'dare:picture', bytes: null })
    }
  })
