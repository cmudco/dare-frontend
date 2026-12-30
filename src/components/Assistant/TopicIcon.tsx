import { createElement } from 'react'
import { cn } from '@/lib/utils'
import { cardIconClass } from './CardFace'
import { iconOfPage } from './cardIcons'

interface TopicIconProps {
  path: string | null | undefined
  isProblem?: boolean
}

/** What news is about; red when something went wrong. */
export const TopicIcon = ({ path, isProblem = false }: TopicIconProps) =>
  createElement(iconOfPage(path), {
    className: cn(cardIconClass, isProblem && 'text-dare'),
    'aria-hidden': true,
  })
