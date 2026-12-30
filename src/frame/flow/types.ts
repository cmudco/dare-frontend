import type { SectionText } from '../core/section'

type Tone = 'strong' | 'quiet' | 'dashed'

export interface FlowNode {
  id: string
  title: string
  note?: string
  tone?: Tone
  group?: string
  /** Makes the box a button that shows this text. */
  detail?: string
}

export type FlowLink = [
  from: string,
  to: string,
  label?: string,
  style?: 'dashed',
]

export interface FlowOptions extends SectionText {
  hint?: string
  groups?: { id: string; title: string }[]
  nodes: FlowNode[]
  links?: FlowLink[]
}
