/** What an artifact is: decides how it is shown and downloaded. */
export enum ArtifactKind {
  VISUAL = 'visual',
  PAGE = 'page',
  SLIDES = 'slides',
  DOCUMENT = 'document',

  // Made before the four above; they keep opening.
  MARKDOWN = 'markdown',
  CODE = 'code',
  DIAGRAM = 'diagram',
  CHART = 'chart',
  REACT = 'react',
  DOCX = 'docx',
  PPTX = 'pptx',
  PDF = 'pdf',
  HTML = 'html',
  SVG = 'svg',

  /** Only research mode makes these. */
  EXCALIDRAW = 'excalidraw',
}
