import { Link } from 'react-router-dom'
import { LockClosedIcon } from '@heroicons/react/20/solid'
import { cn } from '@/lib/utils'
import { SidebarTooltip } from './SidebarTooltip'

interface SidebarNavItemProps {
  name: string
  icon: React.ElementType
  path: string
  isActive: boolean
  isCollapsed: boolean
  variant: 'main' | 'footer'
  /** When an assessment locks the page: the moment it opens again. */
  lockedUntil?: string
}

const SidebarNavItem = ({
  name,
  icon: Icon,
  path,
  isActive,
  isCollapsed,
  variant,
  lockedUntil,
}: SidebarNavItemProps) => {
  const shape = cn(
    'flex w-full items-center p-3 text-start leading-tight outline-hidden',
    variant === 'main' ? 'rounded-xl' : 'rounded-lg'
  )
  const content = (
    <>
      <div
        className={cn(
          'relative transition-[margin] duration-300',
          variant === 'main' ? 'mr-2' : 'mr-4',
          isCollapsed && 'ml-[9px]'
        )}
      >
        <Icon
          className='h-5 w-5 shrink-0 font-bold transition-all duration-300'
          style={
            isActive
              ? { fill: 'none', stroke: 'var(--dare)', color: 'var(--dare)' }
              : undefined
          }
        />
        {lockedUntil && (
          <LockClosedIcon className='absolute -right-1.5 -bottom-1.5 h-3 w-3 rounded-full bg-sidebar' />
        )}
      </div>
      <span
        className={cn(
          'whitespace-nowrap transition-opacity duration-300',
          isCollapsed && 'opacity-0',
          isActive && 'text-dare'
        )}
      >
        {name}
      </span>
    </>
  )

  if (lockedUntil) {
    return (
      <SidebarTooltip
        label={
          isCollapsed
            ? `${name}, locked until ${lockedUntil}`
            : `Locked until ${lockedUntil}`
        }
        enabled
      >
        <span
          tabIndex={0}
          aria-disabled
          aria-label={`${name}, locked until ${lockedUntil}`}
          className={cn(shape, 'cursor-not-allowed text-muted-foreground')}
        >
          {content}
        </span>
      </SidebarTooltip>
    )
  }

  return (
    <SidebarTooltip label={name} enabled={isCollapsed}>
      <Link
        to={path}
        className={cn(
          shape,
          'press [--press-scale:1.03_0.92]',
          isActive
            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
            : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus:bg-sidebar-accent focus:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground'
        )}
      >
        {content}
      </Link>
    </SidebarTooltip>
  )
}

export default SidebarNavItem
