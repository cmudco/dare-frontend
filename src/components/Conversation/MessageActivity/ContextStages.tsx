import React from 'react'
import {
  Brain,
  FileText,
  History,
  Image,
  MessagesSquare,
  ScrollText,
  Search,
  Shapes,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { RagMode } from '@/utils/constants/conversation'
import type {
  ContextTraceStage,
  RetrievalTrace,
} from '@/redux/types/conversation'
import { StepHeader } from '../Timeline'
import {
  formatChars,
  formatMs,
  keptSnippetCount,
  stageSources,
} from './activitySummary'
import { NaiveSnippets, SourceSnippets } from './SnippetList'

/** Same vocabulary as the retrieval-mode cards in settings. */
const MODE_LABELS: Record<string, string> = {
  [RagMode.NAIVE]: 'Fast',
  [RagMode.ADVANCED]: 'Thorough',
  [RagMode.AGENTIC]: 'Autonomous',
  [RagMode.GRAPH]: 'Graph',
}

const STAGES: Record<
  ContextTraceStage['kind'],
  { title: string; icon: LucideIcon }
> = {
  prompt: { title: 'System prompt', icon: ScrollText },
  referencedConversations: {
    title: 'Referenced conversations',
    icon: MessagesSquare,
  },
  summaries: { title: 'Conversation summaries', icon: FileText },
  files: { title: 'Files read in full', icon: FileText },
  retrieval: { title: 'Document retrieval', icon: Search },
  memory: { title: 'Memories recalled', icon: Brain },
  history: { title: 'Conversation history', icon: History },
  media: { title: 'Media attached', icon: Image },
  tools: { title: 'Tools available', icon: Wrench },
  skills: { title: 'What DARE can make', icon: Shapes },
  skill: { title: 'How to make it', icon: Shapes },
}

const stageDetail = (stage: ContextTraceStage): string => {
  switch (stage.kind) {
    case 'prompt':
    case 'skills':
    case 'skill':
      return stage.chars != null ? formatChars(stage.chars) : ''
    case 'referencedConversations':
    case 'summaries':
    case 'memory':
    case 'media':
    case 'tools':
      return stage.count != null ? `${stage.count}` : ''
    case 'files':
      return `${stage.files?.length ?? 0}`
    case 'retrieval': {
      const mode = MODE_LABELS[stage.mode ?? ''] ?? stage.mode ?? ''
      if (stage.mode === RagMode.AGENTIC) {
        return `${mode} — the model searches on demand`
      }
      const kept = keptSnippetCount(stage)
      const filter =
        stage.threshold && stage.threshold > 0
          ? `≥ ${stage.threshold.toFixed(2)}`
          : `top ${stage.topK ?? ''}`
      return `${mode} · ${kept} snippet${kept === 1 ? '' : 's'} · ${filter}`
    }
    case 'history':
      return stage.turns != null
        ? `${stage.turns} turn${stage.turns === 1 ? '' : 's'}`
        : ''
  }
}

export interface ActivityStep {
  key: string
  icon: React.ReactNode
  content: React.ReactNode
}

/**
 * Context-assembly stages as timeline steps: title + settings detail on the
 * left, elapsed time on the right; files list name/size sub-rows and
 * retrieval lists the kept snippets with relative score bars.
 */
export const contextStageSteps = (
  stages: ContextTraceStage[],
  citedIds: ReadonlySet<string>,
  toolSearches: RetrievalTrace[]
): ActivityStep[] =>
  stages.map((stage) => {
    const { title, icon: Icon } = STAGES[stage.kind]
    return {
      key: `context-${stage.kind}`,
      icon: <Icon className='h-3.5 w-3.5' />,
      content: (
        <>
          <div className='flex min-w-0 items-start justify-between gap-2'>
            <StepHeader title={title}>
              <span className='font-normal text-muted-foreground'>
                {stageDetail(stage)}
              </span>
            </StepHeader>
            <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
              {formatMs(stage.ms)}
            </span>
          </div>

          {stage.kind === 'files' && stage.files && (
            <div className='mt-1.5 space-y-0.5'>
              {stage.files.map((file) => (
                <div
                  key={file.name}
                  className='flex items-center justify-between gap-2 text-xs text-muted-foreground'
                >
                  <span className='min-w-0 truncate'>{file.name}</span>
                  <span className='shrink-0 tabular-nums'>
                    {file.sandbox
                      ? 'in sandbox'
                      : file.chars != null
                        ? formatChars(file.chars)
                        : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {stage.kind === 'retrieval' &&
            stageSources(stage, toolSearches).map((source, sourceIndex) => (
              <SourceSnippets
                key={sourceIndex}
                source={source}
                citedIds={citedIds}
              />
            ))}

          {stage.kind === 'retrieval' && stage.snippets && (
            <NaiveSnippets snippets={stage.snippets} />
          )}
        </>
      ),
    }
  })
