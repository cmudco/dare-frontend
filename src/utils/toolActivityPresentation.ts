import { CODE_SANDBOX_TOOL, ToolCallStatus } from '@/utils/constants/dareTools'
import { ToolRequest } from '@/utils/constants/interactionMode'

export interface ToolPresentation {
  title: string
  pendingLabel: string
  executingLabel: string
}

const humanizeIdentifier = (value: string): string => {
  const normalized = value
    .replace(/^mcp__[^_]+__/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!normalized) return 'Tool'
  return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}

/** A tool argument's name for people: `repo_name` and `repoName` alike. */
export const argumentLabel = (name: string) =>
  humanizeIdentifier(name.replace(/([a-z])([A-Z])/g, '$1 $2'))

export const argumentText = (value: unknown) =>
  typeof value === 'string' ? value : JSON.stringify(value)

/** A connected service's tools are named `<server>__<tool>`. */
export const splitToolName = (toolName: string) => {
  const at = toolName.indexOf('__')
  return at === -1
    ? { serverSlug: '', name: toolName }
    : { serverSlug: toolName.slice(0, at), name: toolName.slice(at + 2) }
}

/** The tools that make things, and what they are for the user. */
const MAKING_TOOLS: Record<string, ToolPresentation> = {
  use_skill: {
    title: 'Instructions',
    pendingLabel: 'Choosing how to make it',
    executingLabel: 'Reading how to make it',
  },
  make: {
    title: 'Made',
    pendingLabel: 'Making it',
    executingLabel: 'Making it',
  },
  change: {
    title: 'Changed',
    pendingLabel: 'Changing it',
    executingLabel: 'Changing it',
  },
}

/** What the AI asks the user for when a provider tool is off in Manual. */
const TOOL_REQUESTS: Record<string, ToolPresentation> = {
  [ToolRequest.WEB_SEARCH]: {
    title: 'Search the web',
    pendingLabel: 'Preparing a web search',
    executingLabel: 'Searching the web',
  },
  [ToolRequest.WEB_FETCH]: {
    title: 'Open a web page',
    pendingLabel: 'Preparing to read a webpage',
    executingLabel: 'Reading a webpage',
  },
  [ToolRequest.CODE_SANDBOX]: {
    title: 'Run code',
    pendingLabel: 'Preparing code',
    executingLabel: 'Running code',
  },
}

export const getToolPresentation = (toolName: string): ToolPresentation => {
  const normalized = toolName.toLowerCase()
  const known = MAKING_TOOLS[normalized] ?? TOOL_REQUESTS[normalized]
  if (known) return known

  if (normalized === CODE_SANDBOX_TOOL) {
    return {
      title: 'Ran code',
      pendingLabel: 'Preparing code',
      executingLabel: 'Running code',
    }
  }
  if (normalized.includes('search_documents')) {
    return {
      title: 'Source search',
      pendingLabel: 'Preparing a source search',
      executingLabel: 'Searching your selected sources',
    }
  }
  if (normalized === 'search_tool_results') {
    return {
      title: 'Earlier results',
      pendingLabel: 'Preparing to check earlier results',
      executingLabel: 'Checking earlier results',
    }
  }
  if (normalized.includes('web_search')) {
    return {
      title: 'Web search',
      pendingLabel: 'Preparing a web search',
      executingLabel: 'Searching the web',
    }
  }
  if (
    normalized.includes('web_fetch') ||
    normalized.includes('url_context') ||
    normalized.includes('fetch_url')
  ) {
    return {
      title: 'Web page',
      pendingLabel: 'Preparing to read a webpage',
      executingLabel: 'Reading a webpage',
    }
  }
  if (
    normalized.includes('create_doc') ||
    normalized.includes('render_document') ||
    normalized.includes('render_quill')
  ) {
    return {
      title: 'Document',
      pendingLabel: 'Preparing a document',
      executingLabel: 'Creating your document',
    }
  }
  if (
    normalized.includes('create_ppt') ||
    normalized.includes('presentation')
  ) {
    return {
      title: 'Presentation',
      pendingLabel: 'Preparing a presentation',
      executingLabel: 'Creating your presentation',
    }
  }
  if (normalized.includes('chart')) {
    return {
      title: 'Chart',
      pendingLabel: 'Preparing a chart',
      executingLabel: 'Building your chart',
    }
  }
  if (normalized.includes('diagram') || normalized.includes('mermaid')) {
    return {
      title: 'Diagram',
      pendingLabel: 'Preparing a diagram',
      executingLabel: 'Drawing your diagram',
    }
  }
  if (normalized.includes('image')) {
    return {
      title: 'Image',
      pendingLabel: 'Preparing an image',
      executingLabel: 'Generating your image',
    }
  }

  const title = humanizeIdentifier(splitToolName(toolName).name)
  return {
    title,
    pendingLabel: `Preparing ${title.toLowerCase()}`,
    executingLabel: `Using ${title.toLowerCase()}`,
  }
}

export const getToolStatusLabel = (status: ToolCallStatus): string => {
  switch (status) {
    case ToolCallStatus.PENDING:
      return 'Preparing'
    case ToolCallStatus.AWAITING_APPROVAL:
      return 'Waiting for you'
    case ToolCallStatus.EXECUTING:
      return 'Running'
    case ToolCallStatus.COMPLETED:
      return 'Complete'
    case ToolCallStatus.FAILED:
      return 'Needs attention'
    case ToolCallStatus.CANCELLED:
      return 'Not run'
  }
}

export const getToolSourceLabel = (serverSlug: string): string => {
  if (!serverSlug || serverSlug === 'dare') return 'DARE'
  if (serverSlug === 'anthropic') return 'Anthropic'
  if (serverSlug === 'gemini') return 'Gemini'
  if (serverSlug === 'openai') return 'OpenAI'
  return humanizeIdentifier(serverSlug)
}
