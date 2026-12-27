import type { ArtifactSource } from '@/redux/types/artifact'
import type { DocxDocumentConfig } from '@/redux/types/dareToolResults'
import { downloadArtifactAPI } from '@/api/artifacts'
import { ArtifactKind } from '@/utils/constants/artifact'
import { ArtifactDownloadFormat } from '@/utils/constants/artifactDownloads'
import { sourceFile } from './artifactDownloadOptions'
import { generateChartSvg } from './chartExport'
import { generateMermaidSvg } from './diagramExport'
import { sanitizeDownloadTitle, triggerBrowserDownload } from './fileDownload'
import { generatePptxFromSvgArtifact } from './pptxExport'
import {
  convertSvgToImageBlob,
  generateRasterPdfFromSvg,
  generateSvgPdfBlob,
} from './svgExport'
import { generateDocxBlob } from './docxGeneration'

export async function downloadArtifact(
  artifact: ArtifactSource & { id: number },
  format: ArtifactDownloadFormat
) {
  const { id, kind, content } = artifact
  const sanitizedTitle = sanitizeDownloadTitle(artifact.title)

  if (kind === ArtifactKind.PDF && format === ArtifactDownloadFormat.PDF) {
    // Content is a data:application/pdf;base64 URI — decode client-side.
    const response = await fetch(content)
    const blob = await response.blob()
    triggerBrowserDownload(blob, `${sanitizedTitle}.pdf`)
    return
  }

  if (kind === ArtifactKind.DOCX && format === ArtifactDownloadFormat.DOCX) {
    const config = JSON.parse(content) as DocxDocumentConfig
    const blob = await generateDocxBlob(config)
    triggerBrowserDownload(blob, `${sanitizedTitle}.docx`)
    return
  }

  if (isBackendDownload(kind, format)) {
    const response = await downloadArtifactAPI(id, format)
    triggerBrowserDownload(
      response.blob,
      response.filename || `${sanitizedTitle}.${format}`
    )
    return
  }

  if (kind === ArtifactKind.DIAGRAM) {
    await downloadDiagramArtifact(content, format, sanitizedTitle)
    return
  }

  if (kind === ArtifactKind.CHART) {
    await downloadChartArtifact(content, format, sanitizedTitle)
    return
  }

  const { blob, extension } = sourceFile(artifact)
  triggerBrowserDownload(blob, `${sanitizedTitle}.${extension}`)
}

function isBackendDownload(
  kind: ArtifactKind,
  format: ArtifactDownloadFormat
): format is ArtifactDownloadFormat.PPTX | ArtifactDownloadFormat.PDF {
  return (
    (kind === ArtifactKind.PPTX &&
      (format === ArtifactDownloadFormat.PPTX ||
        format === ArtifactDownloadFormat.PDF)) ||
    (kind === ArtifactKind.DOCX && format === ArtifactDownloadFormat.PDF)
  )
}

async function downloadDiagramArtifact(
  content: string,
  format: ArtifactDownloadFormat,
  sanitizedTitle: string
) {
  if (format === ArtifactDownloadFormat.MMD) {
    triggerBrowserDownload(
      new Blob([content], { type: 'text/plain;charset=utf-8' }),
      `${sanitizedTitle}.mmd`
    )
    return
  }

  const svg = await generateMermaidSvg(content, {
    rasterSafe: format !== ArtifactDownloadFormat.SVG,
  })

  if (format === ArtifactDownloadFormat.SVG) {
    triggerBrowserDownload(
      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      `${sanitizedTitle}.svg`
    )
  } else if (format === ArtifactDownloadFormat.PPTX) {
    const blob = await generatePptxFromSvgArtifact(svg, sanitizedTitle)
    triggerBrowserDownload(blob, `${sanitizedTitle}.pptx`)
  } else if (format === ArtifactDownloadFormat.PDF) {
    const blob = await generateRasterPdfFromSvg(svg)
    triggerBrowserDownload(blob, `${sanitizedTitle}.pdf`)
  } else if (isRasterImageFormat(format)) {
    const blob = await convertSvgToImageBlob(svg, format)
    triggerBrowserDownload(blob, getRasterFilename(sanitizedTitle, format))
  }
}

async function downloadChartArtifact(
  content: string,
  format: ArtifactDownloadFormat,
  sanitizedTitle: string
) {
  if (format === ArtifactDownloadFormat.CHART_JSON) {
    triggerBrowserDownload(
      new Blob([content], { type: 'application/json;charset=utf-8' }),
      `${sanitizedTitle}.json`
    )
    return
  }

  const svg = generateChartSvg(content)
  if (format === ArtifactDownloadFormat.SVG) {
    triggerBrowserDownload(
      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      `${sanitizedTitle}.svg`
    )
  } else if (format === ArtifactDownloadFormat.PPTX) {
    const blob = await generatePptxFromSvgArtifact(svg, sanitizedTitle)
    triggerBrowserDownload(blob, `${sanitizedTitle}.pptx`)
  } else if (format === ArtifactDownloadFormat.PDF) {
    const blob = await generateSvgPdfBlob(svg)
    triggerBrowserDownload(blob, `${sanitizedTitle}.pdf`)
  } else if (isRasterImageFormat(format)) {
    const blob = await convertSvgToImageBlob(svg, format)
    triggerBrowserDownload(blob, getRasterFilename(sanitizedTitle, format))
  }
}

function isRasterImageFormat(
  format: ArtifactDownloadFormat
): format is ArtifactDownloadFormat.PNG | ArtifactDownloadFormat.JPEG {
  return (
    format === ArtifactDownloadFormat.PNG ||
    format === ArtifactDownloadFormat.JPEG
  )
}

function getRasterFilename(title: string, format: ArtifactDownloadFormat) {
  return `${title}.${format === ArtifactDownloadFormat.JPEG ? 'jpg' : 'png'}`
}
