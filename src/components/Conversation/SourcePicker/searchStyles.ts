import { RagMode } from '@/utils/constants/conversation'

export const SEARCH_STYLES: Record<RagMode, { label: string; hint: string }> = {
  [RagMode.NAIVE]: {
    label: 'Fast',
    hint: 'One direct lookup. Quickest and cheapest.',
  },
  [RagMode.ADVANCED]: {
    label: 'Thorough',
    hint: 'Looks wider, then keeps the best. Recommended.',
  },
  [RagMode.AGENTIC]: {
    label: 'Autonomous',
    hint: 'The AI searches again until it has enough.',
  },
  [RagMode.GRAPH]: {
    label: 'Graph',
    hint: 'Thorough, and follows names across documents.',
  },
}
