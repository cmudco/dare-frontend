import { useDispatch, useSelector } from 'react-redux'
import { getUserData, userLogout } from './redux/asyncThunks/user'
import { AppDispatch, RootState } from './redux/store'
import AppRoutes from './routes/AppRoutes'
import Loader from './components/Loader'
import { useEffect } from 'react'
import { selectResolvedMode, selectTheme } from './redux/themeSlice'
import { Toaster } from '@/components/ui/toaster'
import SharingDialog from '@/components/shared/SharingDialog'
import PageTourOverlay from '@/components/ConversationTour/PageTourOverlay'
import { tokenExpirationService } from '@/services/tokenExpirationService'
import { clearOldDrafts } from './redux/conversationSlice'
import { useAskBeforeUnload } from './hooks/useAskBeforeUnload'
import { useSocketConnection } from './hooks/useSocketConnection'
import { finishSignOut, whenSessionChangesElsewhere } from './utils/authTokens'
import { catchUpOnNews } from './redux/asyncThunks/notification'
import { fetchFeatureFlags, clearFeatureFlags } from './redux/featureFlagsSlice'

function App() {
  const dispatch = useDispatch<AppDispatch>()
  const { userLoading, user, isAuthenticated } = useSelector(
    (state: RootState) => state.user
  )
  const theme = useSelector(selectTheme)
  const resolvedMode = useSelector(selectResolvedMode)

  // Socket.IO connection management
  useSocketConnection()
  useAskBeforeUnload()

  useEffect(() => {
    finishSignOut().catch((error) =>
      console.error(
        'Revoking the last session failed; it will be retried:',
        error
      )
    )
    // Reloading starts this tab over as whoever is signed in now, if anyone.
    return whenSessionChangesElsewhere(() => window.location.reload())
  }, [])

  useEffect(() => {
    dispatch(clearOldDrafts(1 * 24 * 60 * 60 * 1000))

    if (!user) {
      dispatch(getUserData())
    }
  }, [dispatch, user])

  useEffect(() => {
    const handleTokenExpiration = async () => {
      await dispatch(userLogout())

      const currentPath = window.location.pathname

      if (currentPath !== '/login') {
        try {
          setTimeout(() => {
            window.location.href = '/login'
          }, 50)
        } catch {
          window.location.href = '/login'
        }
      }
    }

    if (isAuthenticated && user) {
      // Password and SSO sign-in end here, so close the session-expired toast.
      tokenExpirationService.dismissExpiredToastIfShown()
      tokenExpirationService.startMonitoring(handleTokenExpiration)
      dispatch(fetchFeatureFlags())
      // The socket brings what comes later, and may take long to connect.
      dispatch(catchUpOnNews())
    } else {
      tokenExpirationService.stopMonitoring()
      dispatch(clearFeatureFlags())
    }

    return () => {
      tokenExpirationService.stopMonitoring()
    }
  }, [isAuthenticated, user, dispatch])

  // The decorative circle belongs to the DARE brand look; other themes
  // (and dark mode) get a plain bg-background canvas from the body.
  const BackgroundCircle = () =>
    theme === 'default' && resolvedMode === 'light' ? (
      <div className='pointer-events-none fixed top-0 left-0 z-[-1] h-full w-full overflow-hidden'>
        <img
          src='/shapes/BgCircle.svg'
          alt=''
          className='absolute top-0 left-0 h-auto w-full object-cover'
        />
      </div>
    ) : null

  if (userLoading) {
    return (
      <div className='fixed inset-0 flex items-center justify-center'>
        <BackgroundCircle />
        <div className='flex h-full items-center justify-center'>
          <Loader className='h-16 w-16 text-red-500' />
        </div>
      </div>
    )
  }

  return (
    <>
      <BackgroundCircle />
      <AppRoutes />
      <Toaster />
      <SharingDialog />
      <PageTourOverlay />
    </>
  )
}

export default App
