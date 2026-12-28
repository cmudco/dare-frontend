/**
 * Copy for the "Ask DARE" assistant panel: per-page intros, the labels shown
 * while (and after) each assistant tool runs, and proposed-change titles.
 */
import { getTourPageKeyFromPath } from '@/components/ConversationTour/tourRoutes'
import type {
  AssistantProposal,
  ProposalAction,
} from '@/schemas/assistantSocket'
import type { ToolArguments } from '@/schemas/toolCalls'
import {
  ProposalActionStatus,
  ProposalActionType,
} from '@/utils/constants/assistant'

export interface AssistantPageIntro {
  title: string
  suggestions: string[]
}

// First match wins, so specific routes come before their parents.
const PAGE_INTROS: [RegExp, AssistantPageIntro][] = [
  [
    /^\/dashboard/,
    {
      title: 'Questions about your dashboard?',
      suggestions: [
        'What needs my attention?',
        'Which model do I spend the most on?',
        'What does Environmental Impact measure?',
      ],
    },
  ],
  [
    /^\/conversation\/.+/,
    {
      title: 'Questions about this chat?',
      suggestions: [
        "What's set up in this chat?",
        'Why did my last reply fail?',
        'Which retrieval mode should I use?',
      ],
    },
  ],
  [
    /^\/conversation/,
    {
      title: 'Starting a new chat?',
      suggestions: [
        'Which model should I pick?',
        'How do I chat with my documents?',
        'What do the chat tools do?',
      ],
    },
  ],
  [
    /^\/projects\/\d+/,
    {
      title: 'Questions about this project?',
      suggestions: [
        "What's in this project?",
        'How do project instructions work?',
        'How do I add files to a project?',
      ],
    },
  ],
  [
    /^\/projects/,
    {
      title: 'Organising work into projects?',
      suggestions: [
        'Sort my chats and files into projects',
        'How do projects work?',
        'What does a project share with its chats?',
      ],
    },
  ],
  [
    /^\/files/,
    {
      title: 'Questions about your sources?',
      suggestions: [
        'Organise my files into folders',
        'Did any of my uploads fail?',
        'Suggest tags for my files',
      ],
    },
  ],
  [
    /^\/knowledge-graphs/,
    {
      title: 'Working with knowledge graphs?',
      suggestions: [
        "Why isn't my graph finished?",
        'How do I use a graph in a chat?',
        'What do relationships add to a graph?',
      ],
    },
  ],
  [
    /^\/workflows/,
    {
      title: 'Building a workflow?',
      suggestions: [
        'How do I build a workflow?',
        'What can a workflow step do?',
        'Did my last run fail?',
      ],
    },
  ],
  [
    /^\/research/,
    {
      title: 'Doing research in DARE?',
      suggestions: [
        'How do I start a research project?',
        'What do Scout and Critic do?',
        'What is the Review Inbox for?',
      ],
    },
  ],
  [
    /^\/billing|^\/groups/,
    {
      title: 'Questions about billing?',
      suggestions: [
        "What's my wallet balance?",
        'How is my usage billed?',
        'What is a LiteLLM key?',
      ],
    },
  ],
  [
    /^\/templates\/agents/,
    {
      title: 'Setting up an agent?',
      suggestions: [
        'Set up an agent for my course assignment',
        'What is an agent in DARE?',
        'How do I use an agent in a chat?',
      ],
    },
  ],
  [
    /^\/templates(\/prompts)?\/?$/,
    {
      title: 'Working with prompts?',
      suggestions: [
        'How do I create a reusable prompt?',
        'How do prompt variables work?',
        'Can I share a prompt with others?',
      ],
    },
  ],
  [
    /^\/settings\/integrations/,
    {
      title: 'Connecting integrations?',
      suggestions: [
        'Which services have I connected?',
        'How do I connect an MCP server?',
        'How do I use MCP tools in a chat?',
      ],
    },
  ],
  [
    /^\/settings\/memory/,
    {
      title: 'Questions about memory?',
      suggestions: [
        'What are the four memory layers?',
        'How do I turn memory off?',
        'Can I import memory from another assistant?',
      ],
    },
  ],
  [
    /^\/settings/,
    {
      title: 'Changing your settings?',
      suggestions: [
        'Where do I add my own API keys?',
        'How do I change my default model?',
      ],
    },
  ],
]

const DEFAULT_INTRO: AssistantPageIntro = {
  title: 'How can I help?',
  suggestions: [
    'What can DARE do?',
    'What needs my attention?',
    'Which model should I use?',
  ],
}

/** The cards in Ask DARE. */
export const hubCardClass =
  'rounded-3xl border border-foreground/12 bg-card p-5 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_14px_34px_-18px_rgb(0_0_0/0.25)]'

/** Asked for the user when they press “See why” on something that stopped. */
export const WHAT_HAPPENED = 'What happened, and what can I do?'

/** In a project's channel the page behind the sidebar does not matter. */
export const PROJECT_INTRO: AssistantPageIntro = {
  title: 'Ask me anything about this project.',
  suggestions: ["What's in this project?", 'What could I do next here?'],
}

const TOUR_SUGGESTION = 'Walk me through this page'

/** The page's intro; pages with a guided tour lead with an offer to run it. */
export const assistantIntroFor = (pathname: string): AssistantPageIntro => {
  const intro =
    PAGE_INTROS.find(([pattern]) => pattern.test(pathname))?.[1] ??
    DEFAULT_INTRO
  if (!getTourPageKeyFromPath(pathname)) return intro
  return { ...intro, suggestions: [TOUR_SUGGESTION, ...intro.suggestions] }
}

const RUN_ACTION = 'run_action'

const TOOL_STEPS: Record<string, { running: string; done: string }> = {
  search_platform_docs: {
    running: 'Searching the DARE docs',
    done: 'Searched the DARE docs',
  },
  get_account_overview: {
    running: 'Checking your account',
    done: 'Checked your account',
  },
  list_my_files: { running: 'Checking your files', done: 'Checked your files' },
  get_conversation: {
    running: 'Looking at this chat',
    done: 'Looked at this chat',
  },
  get_project: {
    running: 'Looking at this project',
    done: 'Looked at this project',
  },
  list_my_projects: {
    running: 'Checking your projects',
    done: 'Checked your projects',
  },
  list_my_conversations: {
    running: 'Checking your chats',
    done: 'Checked your chats',
  },
  list_my_models: {
    running: 'Checking your models',
    done: 'Checked your models',
  },
  search_my_prompts: {
    running: 'Looking through your prompts',
    done: 'Looked through your prompts',
  },
  list_my_graphs: {
    running: 'Checking your knowledge graphs',
    done: 'Checked your knowledge graphs',
  },
  list_my_workflows: {
    running: 'Checking your workflows',
    done: 'Checked your workflows',
  },
  list_my_research: {
    running: 'Checking your research projects',
    done: 'Checked your research projects',
  },
  list_my_connections: {
    running: 'Checking your connected services',
    done: 'Checked your connected services',
  },
  get_usage_breakdown: {
    running: 'Adding up your usage',
    done: 'Added up your usage',
  },
  list_suggestions: {
    running: 'Looking for what needs attention',
    done: 'Looked for what needs attention',
  },
  propose_changes: {
    running: 'Drafting the changes',
    done: 'Drafted the changes',
  },
  search_actions: {
    running: 'Looking up what I can do',
    done: 'Looked up what I can do',
  },
  start_page_tour: {
    running: 'Getting the tour ready',
    done: 'Opened the page tour',
  },
  offer_next_steps: {
    running: 'Thinking of what comes next',
    done: 'Offered what comes next',
  },
}

/** One-line description of a tool step, e.g. `Searched the DARE docs for "x"`. */
export function describeToolStep(
  name: string,
  args: ToolArguments,
  running: boolean
): string {
  if (name === RUN_ACTION && typeof args?.name === 'string') {
    const action = args.name.replace(/_/g, ' ')
    return `${running ? 'Working on' : 'Worked on'} “${action}”`
  }
  const step = TOOL_STEPS[name]
  const base = step ? (running ? step.running : step.done) : 'Using a tool'
  const query = typeof args?.query === 'string' ? args.query : null
  return query ? `${base} for “${query}”` : base
}

const ACTION_TITLES: Record<
  ProposalActionType,
  (action: ProposalAction) => string
> = {
  [ProposalActionType.ADD_TO_FOLDER]: ({ name, files }) =>
    files.length > 0 ? `Add to folder “${name}”` : `Create folder “${name}”`,
  [ProposalActionType.REMOVE_FROM_FOLDER]: ({ name }) =>
    `Remove from folder “${name}”`,
  [ProposalActionType.ADD_TAG]: ({ name, files }) =>
    files.length > 0 ? `Tag with “${name}”` : `Create tag “${name}”`,
  [ProposalActionType.REMOVE_TAG]: ({ name }) => `Remove tag “${name}”`,
  [ProposalActionType.DELETE_FILES]: () => 'Delete files',
  [ProposalActionType.CREATE_PROJECT]: ({ name }) => `Create project “${name}”`,
  [ProposalActionType.ADD_TO_PROJECT]: ({ name }) => `Add to project “${name}”`,
  [ProposalActionType.REMOVE_FROM_PROJECT]: ({ name }) =>
    `Remove from project “${name}”`,
  [ProposalActionType.DELETE_PROJECT]: ({ name }) => `Delete project “${name}”`,
  [ProposalActionType.DELETE_CONVERSATIONS]: () => 'Delete chats',
  [ProposalActionType.ADD_GRAPH_TO_CHATS]: ({ name }) => `Use graph “${name}”`,
  [ProposalActionType.REMOVE_GRAPH_FROM_CHATS]: ({ name }) =>
    `Stop using graph “${name}”`,
  [ProposalActionType.SEARCH_FILES_IN_CHATS]: () =>
    'Search instead of reading in full',
  [ProposalActionType.SET_MAX_TOKENS]: ({ maxTokens }) =>
    `Set Max Tokens to ${maxTokens?.toLocaleString()}`,
  [ProposalActionType.REPROCESS_FILES]: () => 'Read again from the start',
  [ProposalActionType.CREATE_AGENT]: ({ name }) => `Create agent “${name}”`,
  [ProposalActionType.RUN_ACTION]: ({ name }) => name,
}

export const proposalActionTitle = (action: ProposalAction) =>
  ACTION_TITLES[action.type](action)

/** The questions Ask DARE filled in for chats it just made, for their message box. */
export const waitingQuestions = (proposals: AssistantProposal[]) =>
  proposals
    .flatMap(({ actions }) => actions)
    .flatMap(({ status, run }) =>
      run?.question && status === ProposalActionStatus.APPLIED
        ? [
            {
              conversationId: run.page.replace('/conversation/', ''),
              text: run.question,
            },
          ]
        : []
    )

export const isDeleteAction = (type: ProposalActionType) =>
  type === ProposalActionType.DELETE_FILES ||
  type === ProposalActionType.DELETE_PROJECT ||
  type === ProposalActionType.DELETE_CONVERSATIONS
