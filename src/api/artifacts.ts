import { baseRequest } from '@/utils/requests'
import { METHOD } from '@/utils/constants/requests'
import type { Artifact, SnippetArtifactRequest } from '@/redux/types/artifact'
import { ArtifactDownloadFormat } from '@/utils/constants/artifactDownloads'

/** Every version of a chat's artifacts, newest first. */
export const getArtifactsAPI = (conversationId: string) =>
  baseRequest<Artifact[]>({
    url: `api/conversations/${conversationId}/artifacts/`,
    method: METHOD.GET,
  })

/** One version of a chat's artifacts, always with its content. */
export const getArtifactAPI = (conversationId: string, artifactId: number) =>
  baseRequest<Artifact>({
    url: `api/conversations/${conversationId}/artifacts/${artifactId}/`,
    method: METHOD.GET,
  })

/** Saves an edit by hand as the next version. */
export const updateArtifactContentAPI = (artifactId: number, content: string) =>
  baseRequest<Artifact>({
    url: `api/artifacts/${artifactId}/content/`,
    method: METHOD.PATCH,
    data: { content },
  })

/** Opening the same code block again gives its latest saved version. */
export const createSnippetArtifactAPI = (
  conversationId: string,
  request: SnippetArtifactRequest
) =>
  baseRequest<Artifact>({
    url: `api/conversations/${conversationId}/artifacts/`,
    method: METHOD.POST,
    data: request,
  })

export const downloadArtifactAPI = (
  artifactId: number,
  format: ArtifactDownloadFormat.PPTX | ArtifactDownloadFormat.PDF
) =>
  baseRequest({
    url: `api/artifacts/${artifactId}/download/`,
    method: METHOD.GET,
    params: { format },
    responseType: 'blob',
  })
