// Ask DARE as the one place that tells the user what happened to their work.
import { createSelector } from '@reduxjs/toolkit'
import {
  NotificationDeliveryType,
  type Notification,
} from '@/redux/types/notification'
import { ChannelKind, type Channel } from '@/redux/types/channel'
import { HelpTab } from '@/redux/types/feedback'
import { ProactiveHelp } from '@/utils/constants/suggestion'
import { isUnread, needsUser } from './notificationSlice'
import type { RootState } from './store'
import { selectProactiveHelp } from './suggestionSlice'

/** With suggestions off, the bell counts in place of the Ask DARE button. */
export const selectIsHubOn = (state: RootState) =>
  selectProactiveHelp(state) !== ProactiveHelp.OFF

/** All news arrives in Today; a project's own shows in its channel as well. */
const belongsIn = (channel: Channel, news: Notification) =>
  channel.kind === ChannelKind.TODAY ||
  (channel.kind === ChannelKind.PROJECT && channel.id === news.projectId)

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

/** How much of it is about each project, by project id. */
export const selectUnseenByProject = createSelector(
  selectUnseenNews,
  (unseen) => {
    const counts: Record<number, number> = {}
    for (const { projectId } of unseen)
      if (projectId !== null) counts[projectId] = (counts[projectId] ?? 0) + 1
    return counts
  }
)

/** The open channel's news: what needs the user, newest first, and the rest. */
export const selectChannelNews = createSelector(
  selectAllNews,
  (state: RootState) => state.assistant.channel,
  (all, channel) => {
    const news = all.filter((item) => belongsIn(channel, item))
    return {
      waiting: news.filter(needsUser),
      told: news.filter((item) => !needsUser(item)),
    }
  }
)

/** The ids of the news the user can see in the sidebar right now. */
export const selectNewsOnScreen = createSelector(
  selectAllNews,
  (state: RootState) =>
    state.feedback.isOpen && state.feedback.tab === HelpTab.CHAT
      ? state.assistant.channel
      : null,
  (all, channel) =>
    channel
      ? all.filter((news) => belongsIn(channel, news)).map(({ id }) => id)
      : []
)

export const selectIsNewsOnScreen = (state: RootState, id: number) =>
  selectNewsOnScreen(state).includes(id)

/** The job that started last, while one is running. */
export const selectRunningJob = createSelector(
  selectAllNews,
  (news) =>
    news
      .filter(({ progress }) => progress !== null)
      .sort((a, b) => b.id - a.id)[0] ?? null
)
