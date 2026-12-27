import type { ArtifactSidecarTab, ArtifactSource } from '@/redux/types/artifact'
import { ArtifactKind } from '@/utils/constants/artifact'

type Editable = Pick<ArtifactSource, 'kind'>

const LIVE_PREVIEW_KINDS = new Set([
  ArtifactKind.REACT,
  ArtifactKind.HTML,
  ArtifactKind.SVG,
  ArtifactKind.DIAGRAM,
])

/** Kinds that also render a live preview of their code. */
const hasLivePreview = ({ kind }: Editable) => LIVE_PREVIEW_KINDS.has(kind)

/** Kinds whose content is source code a user can edit in the sidecar. */
export const isEditableArtifact = (artifact: Editable) =>
  hasLivePreview(artifact) || artifact.kind === ArtifactKind.CODE

export const sidecarTabsFor = (artifact: Editable): ArtifactSidecarTab[] => {
  if (hasLivePreview(artifact)) return ['preview', 'code', 'split', 'all']
  if (artifact.kind === ArtifactKind.CODE) return ['code', 'all']
  return ['preview', 'all']
}

/** The requested tab when the artifact offers it, otherwise its first tab. */
export const resolveSidecarTab = (
  artifact: Editable,
  requested: ArtifactSidecarTab
): ArtifactSidecarTab => {
  const tabs = sidecarTabsFor(artifact)
  return tabs.includes(requested) ? requested : tabs[0]
}

/** Languages whose files do not end in the language's name. */
const EXTENSIONS: Record<string, string> = {
  python: 'py',
  javascript: 'js',
  typescript: 'ts',
  csharp: 'cs',
  rust: 'rs',
  ruby: 'rb',
  bash: 'sh',
  shell: 'sh',
  text: 'txt',
}

/** How a file of this language ends, such as `py` for Python. */
export const extensionFor = (language: string | null) =>
  EXTENSIONS[language ?? 'text'] ?? language

export const isTypeScript = (language: string | null) =>
  ['tsx', 'ts', 'typescript'].includes(language ?? '')

export type FencePreviewKind = 'react' | 'html' | 'svg'

const FENCE_PREVIEW_KINDS: Record<string, FencePreviewKind> = {
  jsx: 'react',
  tsx: 'react',
  html: 'html',
  svg: 'svg',
}

/** Chat fences that render as something to look at, shown as artifact cards. */
export const fencePreviewKind = (language: string): FencePreviewKind | null =>
  FENCE_PREVIEW_KINDS[language.toLowerCase()] ?? null
