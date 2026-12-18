import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAssessmentSync } from '@/hooks/useAssessmentSync'
import { useAppSelector } from '@/redux/hooks'
import {
  selectAssessmentsLoaded,
  selectIsAssessmentLocked,
} from '@/redux/assessmentSlice'
import {
  ASSESSMENT_HOME_PATH,
  isPathOpenDuringAssessment,
} from '@/utils/assessment'

/**
 * Holds the signed-in app until the server has said whether an assessment
 * locks this account, then keeps a locked student on the pages left open.
 */
const AssessmentGate: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  useAssessmentSync()
  const { pathname } = useLocation()
  const loaded = useAppSelector(selectAssessmentsLoaded)
  const locked = useAppSelector(selectIsAssessmentLocked)

  if (!loaded) return null
  if (locked && !isPathOpenDuringAssessment(pathname)) {
    return <Navigate to={ASSESSMENT_HOME_PATH} replace />
  }
  return <>{children}</>
}

export default AssessmentGate
