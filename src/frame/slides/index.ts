import PptxGenJS from 'pptxgenjs'
import type { ThemeToken } from '@/components/Artifacts/frameProtocol'
import { paintedColor } from '../core/color'
import { handOver } from '../office/preview'
import { showSlides } from './slidePreview'

/** DARE's colors as PptxGenJS takes them, hex without the #. */
type SlideTheme = Record<'from' | 'to' | 'text' | 'background', string>
type BuildSlides = (pptx: PptxGenJS, theme: SlideTheme) => Promise<void>

declare global {
  interface Window {
    makeSlides(build: BuildSlides): void
  }
}

const hexOf = (name: ThemeToken) =>
  paintedColor(window.dareFrame.token(name))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')

/** The types of PptxGenJS leave out its list of slides. */
type Deck = PptxGenJS & { slides: unknown[] }

const makeSlides = async (build: BuildSlides) => {
  const pptx = new PptxGenJS() as Deck
  pptx.layout = 'LAYOUT_WIDE'
  await build(pptx, {
    from: hexOf('brand-from'),
    to: hexOf('brand-to'),
    // A file is the same for every reader, so it knows no dark mode.
    text: '0a0a0a',
    background: 'ffffff',
  })
  if (pptx.slides.length === 0) {
    throw new Error('The source must add at least one slide.')
  }
  pptx.title = document.title
  const file = new Blob([await pptx.write()])
  handOver(await file.arrayBuffer(), showSlides)
}

window.makeSlides = (build) => window.dareFrame.waitFor(makeSlides(build))
