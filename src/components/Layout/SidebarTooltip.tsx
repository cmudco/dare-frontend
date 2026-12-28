import type { ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'

interface SidebarTooltipProps {
  label: string
  /** Off while the sidebar is open and shows the names itself. */
  enabled: boolean
  children: ReactElement
}

/** Names an icon in the closed sidebar on hover or focus. */
export const SidebarTooltip = ({
  label,
  enabled,
  children,
}: SidebarTooltipProps) => (
  // A name the mouse can move onto would block the next icon's.
  <Tooltip disableHoverableContent delayDuration={200}>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    {enabled && <TooltipContent side='right'>{label}</TooltipContent>}
  </Tooltip>
)
