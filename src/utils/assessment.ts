import { AssessmentFeature } from '@/redux/types/assessment'

export const ASSESSMENT_HOME_PATH = '/conversation'

/** Pages a student can still open while an assessment is running. */
const OPEN_PATHS = [ASSESSMENT_HOME_PATH, '/help', '/onboarding']

export const isPathOpenDuringAssessment = (pathname: string): boolean =>
  OPEN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  )

export const ASSESSMENT_FEATURE_LABELS: Record<AssessmentFeature, string> = {
  [AssessmentFeature.WEB_SEARCH]: 'Web search',
  [AssessmentFeature.ARTIFACTS]: 'Visuals and files',
  [AssessmentFeature.IMAGE_GENERATION]: 'Image generation',
}

const SECOND_MS = 1000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

const twoDigits = (value: number) => String(value).padStart(2, '0')

/** Time left as a clock: `1:04:09`, or `4:09` inside the last hour. */
export const formatCountdown = (remainingMs: number): string => {
  const total = Math.max(0, Math.ceil(remainingMs / SECOND_MS))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${minutes}:${twoDigits(seconds)}`
}

const plural = (count: number, unit: string) =>
  `${count} ${unit}${count === 1 ? '' : 's'}`

/** A wait in its largest whole unit: `2 days`, `3 hours`, `12 minutes`. */
export const formatWait = (waitMs: number): string => {
  if (waitMs >= DAY_MS) return plural(Math.floor(waitMs / DAY_MS), 'day')
  if (waitMs >= HOUR_MS) return plural(Math.floor(waitMs / HOUR_MS), 'hour')
  if (waitMs >= MINUTE_MS)
    return plural(Math.floor(waitMs / MINUTE_MS), 'minute')
  return 'less than a minute'
}

/** A moment as the student reads it: the time today, the day and time otherwise. */
export const formatMoment = (iso: string): string => {
  const moment = new Date(iso)
  const time = moment.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
  if (moment.toDateString() === new Date().toDateString()) return time
  const day = moment.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  return `${day}, ${time}`
}

/** An ISO moment as the value of a `datetime-local` input, in local time. */
export const toDateTimeInput = (iso: string): string => {
  const moment = new Date(iso)
  const date = [
    moment.getFullYear(),
    twoDigits(moment.getMonth() + 1),
    twoDigits(moment.getDate()),
  ].join('-')
  return `${date}T${twoDigits(moment.getHours())}:${twoDigits(moment.getMinutes())}`
}

export const fromDateTimeInput = (value: string): string =>
  new Date(value).toISOString()
