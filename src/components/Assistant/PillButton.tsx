import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PillButtonProps extends ComponentProps<typeof Button> {
  /** The step the card is about; the other button is the way out. */
  main?: boolean
}

export const PillButton = ({ main, className, ...props }: PillButtonProps) => (
  <Button
    type='button'
    variant={main ? 'default' : 'outline'}
    className={cn(
      'h-10 min-w-0 flex-1 rounded-full px-4 text-sm font-semibold',
      main && 'bg-foreground text-background hover:bg-foreground/85',
      className
    )}
    {...props}
  />
)
