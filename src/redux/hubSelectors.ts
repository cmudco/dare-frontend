// Ask DARE as the one place that tells the user what happened to their work.
import { createSelector } from '@reduxjs/toolkit'
import { NotificationDeliveryType } from '@/redux/types/notification'
import { HelpTab } from '@/redux/types/feedback'
import { ProactiveHelp } from '@/utils/constants/suggestion'
import { isProblem, isUnread } from './notificationSlice'
import type { RootState } from './store'
import { selectProactiveHelp } from './suggestionSlice'

/** With suggestions off, the bell counts in place of the Ask DARE button. */
export const selectIsHubOn = (state: RootState) =>
  selectProactiveHelp(state) !== ProactiveHelp.OFF

/** The user can see this piece of news in the sidebar right now. */
export const selectIsNewsOnScreen = (state: RootState, id: number) =>
  state.feedback.isOpen &&
  (state.feedback.tab === HelpTab.NEWS ||
    (state.feedback.tab === HelpTab.ASSISTANT && state.assistant.newsId === id))

const selectAllNews = createSelector(
  (state: RootState) => state.notification.notifications,
  (notifications) =>
    notifications.filter(
      ({ deliveryType }) => deliveryType === NotificationDeliveryType.PANEL
    )
)

export const selectUnseenNews = createSelector(selectAllNews, (news) =>
  news.filter(isUnread)
)

/** What is unread or still running, problems first, and then everything before. */
export const selectNewsList = createSelector(selectAllNews, (news) => {
  const isCurrent = (item: (typeof news)[number]) =>
    isUnread(item) || item.progress !== null
  return {
    current: news
      .filter(isCurrent)
      .sort((a, b) => Number(isProblem(b)) - Number(isProblem(a))),
    earlier: news.filter((item) => !isCurrent(item)),
  }
})

/** Percent done of the job that started last, while one is running. */
export const selectRunningJob = createSelector(selectAllNews, (news) => {
  const [newest] = news
    .filter(({ progress }) => progress !== null)
    .sort((a, b) => b.id - a.id)
  return newest?.progress ?? null
})

/** The news the open chat is about. */
export const selectThreadNews = createSelector(
  selectAllNews,
  (state: RootState) => state.assistant.newsId,
  (news, newsId) => news.find(({ id }) => id === newsId) ?? null
)
