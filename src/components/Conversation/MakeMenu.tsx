import { useEffect, useRef } from 'react'
import {
  AppWindow,
  ChartColumn,
  ChevronDown,
  FileText,
  Plus,
  Presentation,
  Shapes,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { fetchSkills } from '@/redux/asyncThunks/skill'
import { pickSkill, selectModelCanMake } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectPickedSkill } from '@/redux/skillSlice'

/** The server names its icons as Lucide does. */
const SKILL_ICONS: Record<string, LucideIcon> = {
  'app-window': AppWindow,
  'chart-column': ChartColumn,
  'file-text': FileText,
  presentation: Presentation,
}

const DARE_DECIDES = 'dare-decides'
const WITHOUT_TOOLS = "This model can't make things"

interface MakeMenuItemProps {
  value: string
  icon: LucideIcon
  label: string
  hint: string
}

const MakeMenuItem = ({
  value,
  icon: Icon,
  label,
  hint,
}: MakeMenuItemProps) => (
  <DropdownMenuRadioItem value={value} className='cursor-pointer gap-3 py-2'>
    <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
    <span className='flex-1'>{label}</span>
    <span className='text-xs text-muted-foreground'>{hint}</span>
  </DropdownMenuRadioItem>
)

interface MakeMenuProps {
  /** Hands the keyboard back to the message box. */
  onPicked: () => void
  disabled?: boolean
}

/** Picks what the next message makes; the choice holds for that one message. */
const MakeMenu = ({ onPicked, disabled }: MakeMenuProps) => {
  const dispatch = useAppDispatch()
  const { skills, status } = useAppSelector((state) => state.skill)
  const modelCanMake = useAppSelector(selectModelCanMake)
  const pickedSkill = useAppSelector(selectPickedSkill)
  const picked = modelCanMake ? pickedSkill : null
  const hasPicked = useRef(false)
  const Icon = picked ? (SKILL_ICONS[picked.icon] ?? Shapes) : Plus

  // Before the first opening, so that the menu does not grow while it is open.
  useEffect(() => {
    dispatch(fetchSkills())
  }, [dispatch])

  const pick = (name: string) => {
    hasPicked.current = true
    dispatch(pickSkill(name === DARE_DECIDES ? null : name))
  }
  const returnFocus = (event: Event) => {
    if (!hasPicked.current) return
    hasPicked.current = false
    event.preventDefault()
    onPicked()
  }

  return (
    <DropdownMenu onOpenChange={(isOpen) => isOpen && dispatch(fetchSkills())}>
      {/* A disabled button shows no tooltip of its own. */}
      <span className='shrink-0' title={modelCanMake ? 'Make' : WITHOUT_TOOLS}>
        <DropdownMenuTrigger asChild>
          <Button
            data-tour='make-menu'
            variant='ghost'
            size='sm'
            disabled={disabled || !modelCanMake}
            aria-label={
              modelCanMake
                ? `Make${picked ? `: ${picked.label}` : ''}`
                : WITHOUT_TOOLS
            }
            className={cn(
              'gap-1 rounded-lg px-2.5',
              picked
                ? 'bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary'
                : 'text-muted-foreground'
            )}
          >
            <Icon className='h-4 w-4 shrink-0' />
            <span className='@md/box:@max-[38rem]/box:hidden'>
              {picked?.label ?? 'Make'}
            </span>
            <ChevronDown className='h-3 w-3 shrink-0 opacity-60 @md/box:@max-[38rem]/box:hidden' />
          </Button>
        </DropdownMenuTrigger>
      </span>
      <DropdownMenuContent
        side='top'
        align='start'
        collisionPadding={8}
        className='w-80 max-w-[calc(100vw-1rem)] rounded-xl'
        onCloseAutoFocus={returnFocus}
      >
        <DropdownMenuRadioGroup
          value={picked?.name ?? DARE_DECIDES}
          onValueChange={pick}
        >
          <MakeMenuItem
            value={DARE_DECIDES}
            icon={Shapes}
            label='Let DARE decide'
            hint='From what you ask'
          />
          {skills.map(({ name, label, icon, hint }) => (
            <MakeMenuItem
              key={name}
              value={name}
              icon={SKILL_ICONS[icon] ?? Shapes}
              label={label}
              hint={hint}
            />
          ))}
        </DropdownMenuRadioGroup>
        {status !== 'succeeded' && (
          <p
            role='status'
            className='px-2 py-1.5 text-xs text-muted-foreground'
          >
            {status === 'failed'
              ? "The list didn't load. Open the menu again to retry."
              : 'Loading…'}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default MakeMenu
