import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import { RootState } from '../redux/store'
import AssessmentGate from '@/components/Assessment/AssessmentGate'

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const location = useLocation()
  const { user } = useSelector((state: RootState) => state.user)

  if (!user) {
    return <Navigate to='/login' state={{ from: location }} replace />
  }

  if (user && !user.isActive) {
    return <Navigate to='/login' state={{ from: location }} replace />
  }

  if (
    user &&
    !user.isOnboardingCompleted &&
    location.pathname !== '/onboarding'
  ) {
    return <Navigate to='/onboarding' replace />
  }

  return <AssessmentGate>{children}</AssessmentGate>
}

export default ProtectedRoute
