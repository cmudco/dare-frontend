import { useEffect } from 'react'
import { BellOff, CircleDot, MessageSquareText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { OptionList, type OptionListItem } from '@/components/ui/option-list'
import {
  fetchMutedSuggestions,
  unmuteSuggestion,
} from '@/redux/asyncThunks/suggestion'
import { updateUserProfile } from '@/redux/asyncThunks/user'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectProactiveHelp } from '@/redux/suggestionSlice'
import { ProactiveHelp } from '@/utils/constants/suggestion'
import { toast } from '@/utils/toast'

const OPTIONS: OptionListItem<ProactiveHelp>[] = [
  {
    value: ProactiveHelp.SUGGEST,
    label: 'Suggest',
    description:
      'A small card for problems and waste. Everything else is a dot on the help button.',
  },
  {
    value: ProactiveHelp.QUIET,
    label: 'Quiet',
    description: 'Only the dot. Open Ask DARE to see what it noticed.',
  },
  {
    value: ProactiveHelp.OFF,
    label: 'Off',
    description: 'Ask DARE helps only when you ask.',
  },
]

const ICONS = {
  [ProactiveHelp.SUGGEST]: MessageSquareText,
  [ProactiveHelp.QUIET]: CircleDot,
  [ProactiveHelp.OFF]: BellOff,
}

/** How much Ask DARE raises on its own, and what the user has turned off. */
export const ProactiveHelpSettings = () => {
  const dispatch = useAppDispatch()
  const help = useAppSelector(selectProactiveHelp)
  const saving = useAppSelector((state) => state.user.loading)
  const { muted, revision } = useAppSelector((state) => state.suggestion)

  // A kind can also be turned off from Ask DARE while this page is open.
  useEffect(() => {
    dispatch(fetchMutedSuggestions())
  }, [revision, dispatch])

  const handleChange = async (proactiveHelp: ProactiveHelp) => {
    const result = await dispatch(updateUserProfile({ proactiveHelp }))
    if (updateUserProfile.rejected.match(result))
      toast.error("Couldn't save that. Please try again.")
  }

  const turnOn = async (kind: string) => {
    const result = await dispatch(unmuteSuggestion(kind))
    if (unmuteSuggestion.rejected.match(result))
      toast.error("Couldn't turn that back on. Please try again.")
  }

  return (
    <Card className='border-border bg-card p-6'>
      <h3 className='text-lg font-semibold text-card-foreground'>
        Suggestions from Ask DARE
      </h3>
      <p className='mt-1 mb-4 text-sm text-muted-foreground'>
        Ask DARE can point out a failed reply, a chat that uses many tokens, or
        something waiting for you. It checks your settings and statuses, never
        what your chats say, and it costs nothing.
      </p>
      <OptionList
        legend='Suggestions from Ask DARE'
        options={OPTIONS}
        value={help}
        onChange={handleChange}
        renderIcon={(value, className) => {
          const Icon = ICONS[value]
          return <Icon className={className} aria-hidden />
        }}
        disabled={saving}
      />
      {muted.length > 0 && (
        <div className='mt-4 border-t border-border pt-4'>
          <p className='text-sm font-medium text-foreground'>
            Suggestions you turned off
          </p>
          <ul className='mt-1'>
            {muted.map(({ kind, label }) => (
              <li
                key={kind}
                className='flex items-center justify-between gap-3 text-sm text-muted-foreground'
              >
                {label}
                <Button size='sm' variant='ghost' onClick={() => turnOn(kind)}>
                  Turn back on
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
