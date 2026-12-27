/** A way of making things that the user can pick for a message. */
export interface Skill {
  name: string
  label: string
  hint: string
}

export interface SkillState {
  skills: Skill[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
}
