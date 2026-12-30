import * as React from 'react'
import { Clock } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

const PERIODS = ['AM', 'PM'] as const
type Period = (typeof PERIODS)[number]

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTES = Array.from({ length: 60 }, (_, minute) => minute)

interface ClockTime {
  hour: number
  minute: number
  period: Period
}

/** What the columns start from when no time is set yet. */
const NOON: ClockTime = { hour: 12, minute: 0, period: 'PM' }

const twoDigits = (value: number) => String(value).padStart(2, '0')

const toClockTime = (value: string): ClockTime => {
  const [hours, minute] = value.split(':').map(Number)
  return { hour: hours % 12 || 12, minute, period: hours < 12 ? 'AM' : 'PM' }
}

const toValue = ({ hour, minute, period }: ClockTime) =>
  `${twoDigits((hour % 12) + (period === 'PM' ? 12 : 0))}:${twoDigits(minute)}`

const formatClockTime = ({ hour, minute, period }: ClockTime) =>
  `${hour}:${twoDigits(minute)} ${period}`

interface TimeColumnProps<Option extends string | number> {
  label: string
  options: readonly Option[]
  selected?: Option
  format?: (option: Option) => string
  onSelect: (option: Option) => void
}

function TimeColumn<Option extends string | number>({
  label,
  options,
  selected,
  format = String,
  onSelect,
}: TimeColumnProps<Option>) {
  const list = React.useRef<HTMLDivElement>(null)

  // Opens with the chosen option in the middle of the column.
  React.useLayoutEffect(() => {
    const column = list.current
    const chosen = column?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (column && chosen) {
      column.scrollTop =
        chosen.offsetTop - (column.clientHeight - chosen.clientHeight) / 2
    }
  }, [])

  return (
    <div
      ref={list}
      role='listbox'
      aria-label={label}
      className='scrollbar-hide relative flex max-h-56 flex-col gap-0.5 overflow-y-auto p-1'
    >
      {options.map((option) => (
        <Button
          key={option}
          type='button'
          role='option'
          aria-selected={option === selected}
          variant={option === selected ? 'default' : 'ghost'}
          size='sm'
          className='h-8 w-12 shrink-0 tabular-nums'
          onClick={() => onSelect(option)}
        >
          {format(option)}
        </Button>
      ))}
    </div>
  )
}

interface TimePickerProps {
  /** 24-hour time as `HH:mm`, or '' when unset. */
  value: string
  onChange: (value: string) => void
  /** Accessible name of the field, such as "Start time". */
  label: string
  disabled?: boolean
  className?: string
}

/** A time of day picked from hour, minute and AM/PM columns. */
export const TimePicker: React.FC<TimePickerProps> = ({
  value,
  onChange,
  label,
  disabled,
  className,
}) => {
  const time = value ? toClockTime(value) : undefined
  const change = (part: Partial<ClockTime>) =>
    onChange(toValue({ ...(time ?? NOON), ...part }))

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          disabled={disabled}
          aria-label={time ? `${label}: ${formatClockTime(time)}` : label}
          className={cn(
            'justify-start font-normal tabular-nums',
            !time && 'text-muted-foreground',
            className
          )}
        >
          <Clock className='opacity-60' />
          {time ? formatClockTime(time) : 'Time'}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='flex w-auto divide-x divide-border p-0'
      >
        <TimeColumn
          label='Hour'
          options={HOURS}
          selected={time?.hour}
          onSelect={(hour) => change({ hour })}
        />
        <TimeColumn
          label='Minute'
          options={MINUTES}
          selected={time?.minute}
          format={twoDigits}
          onSelect={(minute) => change({ minute })}
        />
        <TimeColumn
          label='AM or PM'
          options={PERIODS}
          selected={time?.period}
          onSelect={(period) => change({ period })}
        />
      </PopoverContent>
    </Popover>
  )
}
