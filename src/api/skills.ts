import type { Skill } from '@/redux/types/skill'
import { METHOD } from '@/utils/constants/requests'
import { baseRequest } from '@/utils/requests'

export const getSkillsAPI = () =>
  baseRequest<Skill[]>({ url: 'api/skills/', method: METHOD.GET })
