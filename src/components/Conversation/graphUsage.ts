import { relationText } from '@/components/KnowledgeGraph/entityKinds'
import type {
  RetrievalTrace,
  RetrievalTraceEntry,
} from '@/redux/types/conversation'

/** Relationships the walk followed to one or more snippets, as sentences. */
export interface GraphChain {
  facts: string[]
  snippets: RetrievalTraceEntry[]
}

export interface GraphUsage {
  helped: boolean
  title: string
  summary: string
  /** Absent on traces saved before each snippet recorded where it came from. */
  score: { search: number; graph: number; onlyGraph: number } | null
  showRoute: boolean
  connections: string[]
  chains: GraphChain[]
  /** The walk ran but used no relationship stated in the documents. */
  namesOnly: boolean
}

const joinNames = (names: string[]) =>
  names.length < 2
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`

/** Older traces have no origin, so any routed snippet counts for them. */
export const addedByGraph = (trace: RetrievalTrace): number => {
  const final = trace.finalEvidence ?? []
  return final.some((entry) => entry.origin)
    ? final.filter((entry) => entry.origin && entry.origin !== 'search').length
    : throughGraph(trace).length
}

const throughGraph = (trace: RetrievalTrace): RetrievalTraceEntry[] =>
  (trace.finalEvidence ?? []).filter((entry) => !!entry.path?.length)

const factsOf = (entry: RetrievalTraceEntry): string[] => {
  const path = entry.path ?? []
  return path.flatMap((step, index) => {
    const prev = path[index - 1]
    if (!prev || !step.relation) return []
    if (prev.kind !== 'entity' || step.kind !== 'entity') return []
    const [subject, object] = step.relationReversed
      ? [step.label, prev.label]
      : [prev.label, step.label]
    return [`${subject} ${relationText(step.relation)} ${object}`]
  })
}

/** Snippets reached along the same stated relationships share one chain. */
const chainsOf = (trace: RetrievalTrace): GraphChain[] => {
  const chains = new Map<string, GraphChain>()
  for (const entry of trace.finalEvidence ?? []) {
    const facts = factsOf(entry)
    if (!facts.length) continue
    const key = facts.join('\n')
    const chain = chains.get(key) ?? { facts, snippets: [] }
    chain.snippets.push(entry)
    chains.set(key, chain)
  }
  return [...chains.values()]
}

/** What happened with the graph on this retrieval, in plain words. */
export const graphUsageOf = (trace: RetrievalTrace): GraphUsage | null => {
  if (trace.source === 'libraries') return null
  const walk = trace.expand?.walk
  const final = trace.finalEvidence ?? []
  const reached = throughGraph(trace)
  const originKnown = final.some((entry) => entry.origin)
  const fromGraph = final.filter(
    (entry) => entry.origin && entry.origin !== 'search'
  )
  const onlyGraph = final.filter((entry) => entry.origin === 'graph_only')
  const score = originKnown
    ? {
        search: final.length - fromGraph.length,
        graph: fromGraph.length,
        onlyGraph: onlyGraph.length,
      }
    : null
  const connections = (walk?.connections ?? []).map((item) => {
    if (item.together) {
      return `${item.from} and ${item.to} appear together in ${plural(item.together, 'chunk')}.`
    }
    return item.via.length
      ? `${item.from} and ${item.to} never appear in the same chunk. They share only names they each appear beside: ${joinNames(item.via)}.`
      : `Nothing in these files connects ${item.from} and ${item.to}.`
  })
  const facts = trace.expand?.storedFacts ?? 0
  if (facts) {
    connections.unshift(
      `The model was given ${plural(facts, 'stored connection')} about the names in your question.`
    )
  }
  const chains = chainsOf(trace)
  const namesOnly = !!walk && !walk.error && !chains.length && !facts
  const base = { score, connections, chains, namesOnly }
  if (walk?.error) {
    return {
      ...base,
      helped: false,
      title: 'Graph walk failed',
      summary: 'The graph walk failed, so this answer uses search alone.',
      showRoute: false,
    }
  }
  if (walk) {
    const names = walk.queryEntities.map((item) => item.entity)
    const start = names.length
      ? `Started from ${joinNames(names)}`
      : 'Started from the chunks search found'
    const added = originKnown ? fromGraph.length : reached.length
    if (!added) {
      return {
        ...base,
        helped: false,
        title: 'Graph added nothing',
        summary: `${start} and walked the graph, but nothing it reached made the final list. This answer uses search results.`,
        showRoute: reached.length > 0,
      }
    }
    return {
      ...base,
      helped: true,
      title: 'How the graph was used',
      summary: chains.length
        ? `${start} and followed relationships stated in your documents, adding ${plural(added, 'snippet')} to the answer's evidence.`
        : `${start} and followed names that appear in the same passages, adding ${plural(added, 'snippet')} to the answer's evidence.`,
      showRoute: true,
    }
  }
  const why = trace.queryAnalysisError
    ? 'The question could not be analyzed, so the graph walk was not tried.'
    : trace.queryAnalysis?.route === 'direct'
      ? 'The question looked answerable from a single chunk, so the graph walk was not used.'
      : ''
  const oneStep = final.filter((entry) => entry.via).length
  if (oneStep) {
    return {
      ...base,
      helped: true,
      title: 'How the graph was used',
      summary:
        `Followed shared names one step, which brought in ${oneStep} of the ${plural(final.length, 'snippet')} used. ${why}`.trim(),
      showRoute: false,
    }
  }
  if (facts) {
    return {
      ...base,
      helped: true,
      title: 'How the graph was used',
      summary: why,
      showRoute: false,
    }
  }
  return why
    ? {
        ...base,
        helped: false,
        title: 'Search only',
        summary: why,
        showRoute: false,
      }
    : null
}
