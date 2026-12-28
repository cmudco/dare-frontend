import { FastForward, Hand, ShieldCheck, type LucideIcon } from 'lucide-react'
import { InteractionMode } from '@/utils/constants/interactionMode'

const ICONS: Record<InteractionMode, LucideIcon> = {
  [InteractionMode.MANUAL]: Hand,
  [InteractionMode.AUGMENTED]: ShieldCheck,
  [InteractionMode.AUTOMATED]: FastForward,
}

interface InteractionModeIconProps {
  mode: InteractionMode
  className?: string
}

export const InteractionModeIcon = ({
  mode,
  className,
}: InteractionModeIconProps) => {
  const Icon = ICONS[mode]
  return <Icon className={className} aria-hidden />
}
