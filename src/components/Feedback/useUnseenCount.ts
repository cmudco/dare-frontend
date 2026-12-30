import { useLocation } from 'react-router-dom'
import { useAppSelector } from '@/redux/hooks'
import { selectUnseenNews } from '@/redux/hubSelectors'
import { leadsTo } from '@/redux/notificationSlice'

/** How much news calls the user, who already sees what the open page is about. */
export const useUnseenCount = () => {
  const { pathname } = useLocation()
  return useAppSelector(selectUnseenNews).filter(
    (news) => !leadsTo(news, pathname)
  ).length
}
