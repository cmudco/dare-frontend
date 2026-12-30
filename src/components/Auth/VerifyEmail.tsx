import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import AuthCard from './AuthCard'
import { verifyEmailRegistration } from '@/redux/asyncThunks/user'
import { loginUrlAfterEmailLink } from '@/utils/loginUrl'

const VerifyEmailScreen = () => {
  const [searchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const { loading, error, successMessage } = useAppSelector(
    (state) => state.user
  )
  const [alreadyVerified, setAlreadyVerified] = useState(false)
  const [approvalRequired, setApprovalRequired] = useState(false)
  const verificationRequested = useRef(false)

  useEffect(() => {
    const key = searchParams.get('key')
    // Guard against duplicate requests (StrictMode/remounts): the second POST
    // would land after the key is consumed and surface a spurious error
    if (key && !verificationRequested.current) {
      verificationRequested.current = true
      dispatch(verifyEmailRegistration({ key }))
        .unwrap()
        .then((data) => {
          setAlreadyVerified(Boolean(data?.alreadyVerified))
          setApprovalRequired(Boolean(data?.approvalRequired))
        })
        .catch(() => {})
    }
  }, [searchParams, dispatch])

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        // A full load picks up the new session, so DARE's login opens the dashboard.
        window.location.href = loginUrlAfterEmailLink(searchParams)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [successMessage, searchParams])

  return (
    <AuthCard
      title='Email Verification'
      subtitle={
        successMessage
          ? approvalRequired
            ? 'Your email is verified. Please wait for administrator approval before signing in.'
            : alreadyVerified
              ? 'Your email is already verified.'
              : 'Your email has been verified successfully.'
          : 'Verifying your email...'
      }
      subtitleClassName='text-center'
      inputs={[]}
      formikConfig={{
        initialValues: {},
        onSubmit: () => {},
      }}
      buttonText=''
      showBackButton={false}
      showForgotPassword={false}
      showprivacyPolicy={false}
    >
      {loading && (
        <div className='flex flex-col items-center justify-center'>
          <div className='h-8 w-8 animate-spin rounded-full border-b-2 border-foreground'></div>
          <p className='mt-4 text-muted-foreground'>Verifying your email...</p>
        </div>
      )}

      {error && (
        <div className='flex justify-center gap-2 text-sm text-destructive'>
          {error}
        </div>
      )}

      {successMessage && (
        <div className='flex flex-col items-center gap-2 text-sm text-green-500'>
          <p>{successMessage}</p>
          <p className='text-center text-muted-foreground'>
            Redirecting to login...
          </p>
        </div>
      )}
    </AuthCard>
  )
}

export default VerifyEmailScreen
