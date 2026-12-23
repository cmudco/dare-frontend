import React from 'react'
import SourceCheck from '@/components/Conversation/SourceCheck'

interface SourceGroupRowProps {
  icon: React.ReactNode
  label: string
  meta: React.ReactNode
  checked: boolean
  disabled?: boolean
  /** Lets the label take the free width, pushing meta to the right edge. */
  fillLabel?: boolean
  onToggle: () => void
}

const SourceGroupRow: React.FC<SourceGroupRowProps> = ({
  icon,
  label,
  meta,
  checked,
  disabled = false,
  fillLabel = false,
  onToggle,
}) => (
  <div
    onClick={() => !disabled && onToggle()}
    className={`flex items-center rounded-md p-2 transition-colors ${
      disabled
        ? 'cursor-not-allowed opacity-50'
        : checked
          ? 'cursor-pointer bg-accent text-accent-foreground'
          : 'cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground'
    }`}
  >
    <SourceCheck checked={checked} />
    {icon}
    <span
      className={`${fillLabel ? 'flex-1 text-sm' : 'text-sm'} ${checked ? 'text-primary' : 'text-foreground'}`}
    >
      {label}
    </span>
    <span className='ml-2 text-xs text-muted-foreground'>{meta}</span>
  </div>
)

export default SourceGroupRow
