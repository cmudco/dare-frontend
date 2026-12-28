import { Bell } from 'lucide-react'
import { useUnseenCount } from '@/components/Feedback/useUnseenCount'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'
import { openHub } from '@/redux/asyncThunks/askDare'
import { closeFeedback } from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectIsHubOn } from '@/redux/hubSelectors'

/** Opens Ask DARE on Today, and counts it when the Ask DARE button does not. */
export const NotificationBell = () => {
  const dispatch = useAppDispatch()
  const isOpen = useAppSelector((state) => state.feedback.isOpen)
  const isHubOn = useAppSelector(selectIsHubOn)
  const unseen = useUnseenCount()
  const isLocked = useAppSelector(selectIsAssessmentLocked)

  // Ask DARE is away during an assessment; the news waits until it is over.
  if (isLocked) return null
  return (
    <Button
      variant='ghost'
      size='icon'
      className='relative hover:bg-accent'
      aria-expanded={isOpen}
      onClick={() => {
        if (isOpen) dispatch(closeFeedback())
        else dispatch(openHub())
      }}
    >
      <Bell className='h-5 w-5' />
      {!isHubOn && unseen > 0 && (
        <Badge
          variant='destructive'
          className='absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full p-0 text-xs font-medium'
        >
          {unseen > 99 ? '99+' : unseen}
        </Badge>
      )}
      <span className='sr-only'>Notifications</span>
    </Button>
  )
}
