import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { fetchMyAssessments } from '@/redux/asyncThunks/assessment'
import {
  selectAssessmentsLoaded,
  selectClockOffsetMs,
  selectNextAssessmentBoundary,
} from '@/redux/assessmentSlice'

/** An instructor can switch on, move or extend an assessment at any time. */
const POLL_MS = 60_000
/** Lands just after a boundary, once the server has moved on. */
const BOUNDARY_CUSHION_MS = 500
const LONGEST_TIMEOUT_MS = 2 ** 31 - 1

/**
 * Keeps the store in step with the server's answer to "which assessment locks
 * me": once on load, every minute, and the moment a window starts or ends.
 */
export function useAssessmentSync(): void {
  const dispatch = useAppDispatch()
  const loaded = useAppSelector(selectAssessmentsLoaded)
  const boundary = useAppSelector(selectNextAssessmentBoundary)
  const clockOffsetMs = useAppSelector(selectClockOffsetMs)

  useEffect(() => {
    if (!loaded) dispatch(fetchMyAssessments())
  }, [dispatch, loaded])

  useEffect(() => {
    const timer = setInterval(() => dispatch(fetchMyAssessments()), POLL_MS)
    return () => clearInterval(timer)
  }, [dispatch])

  useEffect(() => {
    if (boundary === null) return
    const wait = Date.parse(boundary) - (Date.now() + clockOffsetMs)
    const timer = setTimeout(
      () => dispatch(fetchMyAssessments()),
      Math.min(Math.max(wait, 0) + BOUNDARY_CUSHION_MS, LONGEST_TIMEOUT_MS)
    )
    return () => clearTimeout(timer)
  }, [dispatch, boundary, clockOffsetMs])
}
