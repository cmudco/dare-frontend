import type { ReactNode } from 'react'

interface CornerButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}

/** A small button in the corner of a card. */
export const CornerButton = ({
  label,
  onClick,
  disabled,
  children,
}: CornerButtonProps) => (
  <button
    type='button'
    aria-label={label}
    title={label}
    onClick={onClick}
    disabled={disabled}
    className='-my-1 flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50 [&_svg]:size-4'
  >
    {children}
  </button>
)
