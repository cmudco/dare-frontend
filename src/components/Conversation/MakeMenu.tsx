import { useEffect, useRef } from 'react'
import {
  AlignLeft,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { saveModelSettings } from '@/redux/asyncThunks/conversation'
import { fetchSkills } from '@/redux/asyncThunks/skill'
import { pickSkill, selectModelCanMake } from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'

/** The server names its icons as Lucide does. */
const SKILL_ICONS: Record<string, LucideIcon> = {
  'app-window': AppWindow,
  'chart-column': ChartColumn,
  'file-text': FileText,
  presentation: Presentation,
}

const WITHOUT_TOOLS = "This model can't make things"

interface Choice {
  name: string
  icon: LucideIcon
  label: string
  hint: string
}

const JUST_TEXT: Choice = {
  name: 'just-text',
  icon: AlignLeft,
  label: 'Just text',
  hint: 'Written replies only',
}
const DARE_DECIDES: Choice = {
  name: 'dare-decides',
  icon: Shapes,
  label: 'Let DARE decide',
  hint: 'From what you ask',
}

const MakeMenuItem = ({ name, icon: Icon, label, hint }: Choice) => (
  <DropdownMenuRadioItem value={name} className='cursor-pointer gap-3 py-2'>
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

/**
 * Whether replies are just text or DARE decides what to make, which stays, and
 * what the next message makes, which holds for that one message.
 */
const MakeMenu = ({ onPicked, disabled }: MakeMenuProps) => {
  const dispatch = useAppDispatch()
  const { skills, status } = useAppSelector((state) => state.skill)
  const modelCanMake = useAppSelector(selectModelCanMake)
  const dareDecides = useAppSelector(
    (state) => state.conversation.activeConversation?.artifactsEnabled
  )
  const pickedSkill = useAppSelector((state) => state.conversation.pickedSkill)
  const hasPicked = useRef(false)

  const toMake = skills.map(
    (skill): Choice => ({
      ...skill,
      icon: SKILL_ICONS[skill.icon] ?? Shapes,
    })
  )
  const picked = modelCanMake
    ? toMake.find(({ name }) => name === pickedSkill)
    : undefined
  const chosen =
    picked ?? (modelCanMake && dareDecides ? DARE_DECIDES : JUST_TEXT)
  const isPlain = chosen === JUST_TEXT
  const whatItMakes = isPlain ? 'Make' : `Make: ${chosen.label}`
  const title = modelCanMake ? whatItMakes : WITHOUT_TOOLS
  const Icon = isPlain ? Plus : chosen.icon

  // Before the first opening, so that the menu does not grow while it is open.
  useEffect(() => {
    dispatch(fetchSkills())
  }, [dispatch])

  const pick = (name: string) => {
    hasPicked.current = true
    const isKind = toMake.some((kind) => kind.name === name)
    dispatch(pickSkill(isKind ? name : null))
    if (isKind) return
    dispatch(
      saveModelSettings({ artifactsEnabled: name === DARE_DECIDES.name })
    )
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
      <span className='shrink-0' title={title}>
        <DropdownMenuTrigger asChild>
          <Button
            data-tour='make-menu'
            variant='ghost'
            size='sm'
            disabled={disabled || !modelCanMake}
            aria-label={title}
            className={cn(
              'gap-1 rounded-lg px-2.5',
              isPlain
                ? 'text-muted-foreground'
                : 'bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary'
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
        <DropdownMenuRadioGroup value={chosen.name} onValueChange={pick}>
          <MakeMenuItem {...JUST_TEXT} />
          <MakeMenuItem {...DARE_DECIDES} />
          <DropdownMenuSeparator />
          {toMake.map((kind) => (
            <MakeMenuItem key={kind.name} {...kind} />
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
