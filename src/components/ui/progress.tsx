import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  /** Percent, 0 to 100. */
  value: number
}

export const Progress = ({ value, className, ...props }: ProgressProps) => (
  <div
    role='progressbar'
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={value}
    className={cn('overflow-hidden rounded-full bg-muted', className)}
    {...props}
  >
    <div
      className='h-full rounded-full bg-primary transition-[width] duration-300'
      style={{ width: `${value}%` }}
    />
  </div>
)
