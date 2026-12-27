import { downloadArtifactAPI, type ServerFile } from '@/api/artifacts'
import type { Download } from './types'

const fromServer = (label: string, extension: ServerFile): Download => ({
  label,
  extension,
  isForOwner: true,
  make: async ({ id }) => (await downloadArtifactAPI(id, extension)).blob,
})

const SERVER_PDF = fromServer('PDF', 'pdf')

export const POWERPOINT_DOWNLOADS = [
  fromServer('PowerPoint', 'pptx'),
  SERVER_PDF,
]

export const WORD_DOWNLOADS: Download[] = [
  {
    label: 'Word',
    extension: 'docx',
    make: async ({ content }) => {
      const { generateDocxBlob } = await import('./docxGeneration')
      return generateDocxBlob(JSON.parse(content))
    },
  },
  SERVER_PDF,
]

export const PDF_DOWNLOADS: Download[] = [
  {
    label: 'PDF',
    extension: 'pdf',
    // The whole file is there already, as a data: address.
    make: async ({ content }) => (await fetch(content)).blob(),
  },
]

type DrawSvg = (source: string) => Promise<string>

interface Drawing {
  toSvg: DrawSvg
  /** Without HTML inside, which no canvas takes. */
  toPlainSvg: DrawSvg
  toPdf: (svg: string) => Promise<Blob>
}

const filesOf = ({ toSvg, toPlainSvg, toPdf }: Drawing): Download[] => [
  {
    label: 'PowerPoint',
    extension: 'pptx',
    make: async ({ content, title }) => {
      const { generatePptxFromSvgArtifact } = await import('./pptxExport')
      return generatePptxFromSvgArtifact(await toPlainSvg(content), title)
    },
  },
  {
    label: 'PNG',
    extension: 'png',
    make: async ({ content }) => {
      const { convertSvgToImageBlob } = await import('./svgExport')
      return convertSvgToImageBlob(await toPlainSvg(content), 'image/png')
    },
  },
  {
    label: 'JPEG',
    extension: 'jpg',
    make: async ({ content }) => {
      const { convertSvgToImageBlob } = await import('./svgExport')
      return convertSvgToImageBlob(await toPlainSvg(content), 'image/jpeg')
    },
  },
  {
    label: 'SVG',
    extension: 'svg',
    make: async ({ content }) =>
      new Blob([await toSvg(content)], { type: 'image/svg+xml' }),
  },
  {
    label: 'PDF',
    extension: 'pdf',
    make: async ({ content }) => toPdf(await toPlainSvg(content)),
  },
]

const drawChart: DrawSvg = async (source) => {
  const { generateChartSvg } = await import('./chartExport')
  return generateChartSvg(source)
}

export const CHART_DOWNLOADS = filesOf({
  toSvg: drawChart,
  toPlainSvg: drawChart,
  toPdf: async (svg) => {
    const { generateSvgPdfBlob } = await import('./svgExport')
    return generateSvgPdfBlob(svg)
  },
})

const drawDiagram =
  (rasterSafe: boolean): DrawSvg =>
  async (source) => {
    const { generateMermaidSvg } = await import('./diagramExport')
    return generateMermaidSvg(source, { rasterSafe })
  }

export const DIAGRAM_DOWNLOADS = filesOf({
  toSvg: drawDiagram(false),
  toPlainSvg: drawDiagram(true),
  toPdf: async (svg) => {
    const { generateRasterPdfFromSvg } = await import('./svgExport')
    return generateRasterPdfFromSvg(svg)
  },
})
