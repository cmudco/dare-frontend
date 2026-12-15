import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { AppDispatch, RootState } from '../../redux/store'
import { userLogout } from '../../redux/asyncThunks/user'
import { Sun, Moon } from 'lucide-react'
import { toggleMode } from '../../redux/themeSlice'
import NotificationPopover from './NotificationPopover'
import { Avatar } from './Avatar'
import { WalletPopover } from '@/components/wallet/WalletPopover'
import { Logo } from '@/components/Logo'
import { ReleaseHistoryDialog } from '@/components/ReleaseNotes/ReleaseHistoryDialog'
import { fetchReleaseNoteHistory } from '@/redux/asyncThunks/releaseNotes'
import { JoinAssessmentDialog } from '@/components/Assessment/JoinAssessmentDialog'
import UpcomingAssessments from '@/components/Assessment/UpcomingAssessments'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../ui/dropdown-menu'
import { Button } from '../ui/button'

const Header: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const user = useSelector((state: RootState) => state.user.user)
  const assessmentLocked = useSelector(selectIsAssessmentLocked)
  const [releaseHistoryOpen, setReleaseHistoryOpen] = useState(false)
  const [joinAssessmentOpen, setJoinAssessmentOpen] = useState(false)

  const openReleaseHistory = () => {
    setReleaseHistoryOpen(true)
    dispatch(fetchReleaseNoteHistory(1))
  }

  // Wallet state is fetched once by <WalletPopover /> on mount.

  const handleLogout = async () => {
    try {
      await dispatch(userLogout()).unwrap()
    } catch (error) {
      console.error('Revoking the session failed:', error)
    }
    navigate('/login')
  }

  return (
    <header className='top-0 right-0 left-0 flex h-[80px] w-full items-center justify-between border-b border-border bg-background p-1 px-2'>
      <div className='mx-2 flex min-w-0 items-center'>
        <Logo size='md' showTagline animated compactOnMobile />
      </div>

      <div className='mr-1 flex shrink-0 items-center gap-1 sm:mr-3 sm:gap-4'>
        <UpcomingAssessments />

        <WalletPopover />

        <NotificationPopover />

        <Button
          variant='ghost'
          size='icon'
          onClick={() => dispatch(toggleMode())}
        >
          <Sun className='h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90' />
          <Moon className='absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0' />
          <span className='sr-only'>Toggle theme</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant='ghost'
              aria-label='Account menu'
              className='flex items-center gap-x-2 p-0'
            >
              <Avatar user={user} size='md' />
              <div className='hidden flex-col items-start normal-case md:flex'>
                <span className='text-sm font-medium text-foreground'>
                  {user?.name || 'John Doe'}
                </span>
                <span className='text-xs text-muted-foreground'>
                  {user?.email || 'Loading...'}
                </span>
              </div>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align='end'
            className='w-[200px] border border-border bg-popover p-1'
          >
            <DropdownMenuItem
              onClick={() => navigate('/settings')}
              disabled={assessmentLocked}
              className='cursor-pointer py-3 hover:bg-accent hover:text-accent-foreground'
            >
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => navigate('/billing')}
              disabled={assessmentLocked}
              className='cursor-pointer py-3 hover:bg-accent hover:text-accent-foreground'
            >
              Cost Tracking
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setJoinAssessmentOpen(true)}
              className='cursor-pointer py-3 hover:bg-accent hover:text-accent-foreground'
            >
              Enter assessment code
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={openReleaseHistory}
              className='cursor-pointer py-3 hover:bg-accent hover:text-accent-foreground'
            >
              What&apos;s new
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleLogout}
              className='cursor-pointer py-3 text-destructive hover:bg-accent'
            >
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ReleaseHistoryDialog
        open={releaseHistoryOpen}
        onOpenChange={setReleaseHistoryOpen}
      />
      <JoinAssessmentDialog
        open={joinAssessmentOpen}
        onOpenChange={setJoinAssessmentOpen}
      />
    </header>
  )
}

export default Header
