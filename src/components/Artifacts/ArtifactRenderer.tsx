import React from 'react'
import { Markdown } from '@/components/Markdown/Markdown'
import type { ArtifactSource } from '@/redux/types/artifact'
import { ArtifactKind } from '@/utils/constants/artifact'
import {
  ChartRenderer,
  DocxRenderer,
  ExcalidrawRenderer,
  MermaidRenderer,
  PdfRenderer,
  PptxRenderer,
  SandpackRenderer,
} from './renderers'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

interface ArtifactRendererProps {
  artifact: ArtifactSource
}

/** Shows an artifact in the way of its kind. */
export const ArtifactRenderer: React.FC<ArtifactRendererProps> = ({
  artifact,
}) => {
  switch (artifact.kind) {
    case ArtifactKind.CHART:
      try {
        const config = JSON.parse(artifact.content)
        return <ChartRenderer config={config} />
      } catch (e) {
        console.error('Failed to parse chart config:', e)
        return <ErrorDisplay message='Failed to render chart' />
      }

    case ArtifactKind.DIAGRAM:
      return <MermaidRenderer code={artifact.content} />

    case ArtifactKind.HTML:
      return (
        <iframe
          title={artifact.title || 'HTML artifact'}
          srcDoc={artifact.content}
          sandbox='allow-scripts'
          className='h-full min-h-[360px] w-full rounded-lg border border-border bg-white'
        />
      )

    case ArtifactKind.SVG:
      // Wrap so the SVG scales to fit + centers, instead of rendering at its
      // intrinsic size in the corner.
      return (
        <iframe
          title={artifact.title || 'SVG figure'}
          srcDoc={`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}body{display:grid;place-items:center;background:#fff}svg{max-width:100%;max-height:100%;height:auto}</style>${artifact.content}`}
          sandbox=''
          className='h-full min-h-[320px] w-full rounded-lg border border-border bg-white'
        />
      )

    case ArtifactKind.EXCALIDRAW:
      return <ExcalidrawRenderer content={artifact.content} />

    case ArtifactKind.DOCX:
      try {
        const config = JSON.parse(artifact.content)
        return <DocxRenderer config={config} />
      } catch (e) {
        console.error('Failed to parse docx config:', e)
        return <ErrorDisplay message='Failed to render document' />
      }

    case ArtifactKind.PPTX:
      try {
        const config = JSON.parse(artifact.content)
        return <PptxRenderer config={config} />
      } catch (e) {
        console.error('Failed to parse pptx config:', e)
        return <ErrorDisplay message='Failed to render presentation' />
      }

    case ArtifactKind.PDF:
      return <PdfRenderer artifact={artifact} />

    case ArtifactKind.REACT:
      return <SandpackRenderer code={artifact.content} title={artifact.title} />

    case ArtifactKind.CODE:
      return (
        <div className='h-full min-w-0 overflow-auto p-4'>
          <SyntaxHighlighter
            language={artifact.language ?? 'text'}
            style={oneDark}
            customStyle={{
              margin: 0,
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              height: '100%',
            }}
            showLineNumbers
          >
            {artifact.content}
          </SyntaxHighlighter>
        </div>
      )

    case ArtifactKind.MARKDOWN:
      return (
        <div className='h-full min-w-0 overflow-auto p-4 sm:p-6'>
          <div className='prose prose-sm max-w-none break-words dark:prose-invert prose-table:block prose-table:overflow-x-auto'>
            <Markdown content={artifact.content} />
          </div>
        </div>
      )
  }
}

const ErrorDisplay: React.FC<{ message: string }> = ({ message }) => (
  <div className='flex h-full items-center justify-center p-8'>
    <div className='rounded-lg bg-destructive/10 p-4'>
      <p className='text-destructive'>{message}</p>
    </div>
  </div>
)

export default ArtifactRenderer
