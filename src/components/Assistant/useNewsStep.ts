import { useOpenLink } from '@/hooks/useOpenLink'
import { askWhatHappened } from '@/redux/asyncThunks/askDare'
import { newsOpened } from '@/redux/asyncThunks/notification'
import { useAppDispatch } from '@/redux/hooks'
import { isProblem } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'

/** What a piece of news says when it is read, and the step it leads to. */
export const useNewsStep = () => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()

  return (news: Notification) => {
    const { id, message, actionUrl, actionLabel } = news
    if (isProblem(news))
      return {
        text: 'Want me to look into it?',
        step: { label: 'See why', onTake: () => dispatch(askWhatHappened(id)) },
      }
    return {
      text: message,
      step: actionUrl
        ? {
            label: actionLabel || 'Open',
            onTake: () => {
              dispatch(newsOpened(id))
              openLink(actionUrl)
            },
          }
        : undefined,
    }
  }
}
