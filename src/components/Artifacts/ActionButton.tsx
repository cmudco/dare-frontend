import { forwardRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'

interface ActionButtonProps extends ButtonProps {
  icon: LucideIcon
  label: string
}

/** An icon and its word. In a narrow panel only a screen reader says the word. */
const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ icon: Icon, label, ...props }, ref) => (
    <Button
      ref={ref}
      variant='outline'
      size='sm'
      className='h-8 shrink-0 bg-card text-xs'
      title={label}
      {...props}
    >
      <Icon />
      <span className='@max-lg:sr-only'>{label}</span>
    </Button>
  )
)
ActionButton.displayName = 'ActionButton'

export default ActionButton
