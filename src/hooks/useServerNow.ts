import { useEffect, useState } from 'react'
import { useAppSelector } from '@/redux/hooks'
import { selectClockOffsetMs } from '@/redux/assessmentSlice'

/** The server's current time in milliseconds, refreshed every `intervalMs`. */
export function useServerNow(intervalMs: number): number {
  const clockOffsetMs = useAppSelector(selectClockOffsetMs)
  const [now, setNow] = useState(() => Date.now() + clockOffsetMs)

  useEffect(() => {
    const tick = () => setNow(Date.now() + clockOffsetMs)
    tick()
    const timer = setInterval(tick, intervalMs)
    return () => clearInterval(timer)
  }, [clockOffsetMs, intervalMs])

  return now
}
