import * as React from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'

/** The time a newly picked day starts with. */
const DEFAULT_TIME = '09:00'

interface DateTimePickerProps {
  id?: string
  /** Local date and time as `yyyy-MM-ddTHH:mm`, or '' when unset. */
  value: string
  onChange: (value: string) => void
  /** Earliest day that can be picked, as `yyyy-MM-dd`. */
  minDate?: string
  /** Accessible name of the time field, such as "Start time". */
  timeLabel: string
}

/** A day from the calendar with a time beside it. */
export const DateTimePicker: React.FC<DateTimePickerProps> = ({
  id,
  value,
  onChange,
  minDate,
  timeLabel,
}) => {
  const [date, time = ''] = value.split('T')

  return (
    <div className='flex gap-2'>
      <DatePicker
        id={id}
        value={date}
        min={minDate}
        onChange={(day) =>
          onChange(day ? `${day}T${time || DEFAULT_TIME}` : '')
        }
        className='min-w-0 flex-1'
      />
      <Input
        type='time'
        aria-label={timeLabel}
        value={time}
        disabled={!date}
        onChange={(event) =>
          event.target.value && onChange(`${date}T${event.target.value}`)
        }
        className='h-10 w-[8.5rem] shrink-0'
      />
    </div>
  )
}
