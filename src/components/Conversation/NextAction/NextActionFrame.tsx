import type { ReactNode } from 'react'

interface NextActionFrameProps {
  /** Says what the title is, when that needs saying. */
  label?: string
  title: string
  hint?: string
  /** The buttons, the suggested one first. */
  children: ReactNode
}

/** What a finished reply leaves for the user to decide, under that reply. */
export const NextActionFrame = ({
  label,
  title,
  hint,
  children,
}: NextActionFrameProps) => (
  <section
    aria-label={label ?? title}
    className='animate-in rounded-lg border border-primary/40 bg-card p-3 duration-200 fade-in slide-in-from-top-1 motion-reduce:animate-none'
  >
    {label && <p className='text-xs text-muted-foreground'>{label}</p>}
    <p className='text-sm font-medium break-words text-foreground'>{title}</p>
    {hint && <p className='text-xs text-muted-foreground'>{hint}</p>}
    <div className='mt-3 flex flex-wrap items-center gap-2'>{children}</div>
  </section>
)
