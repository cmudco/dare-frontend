import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { initialState } from './initialState/notification'
import {
  fetchNotifications,
  markNewsAsReadThunk,
} from './asyncThunks/notification'
import { assistantEventReceived } from './assistantSlice'
import type { Notification, NotificationState } from './types/notification'
import {
  NotificationCategory,
  NotificationStatus,
  NotificationDeliveryType,
} from './types/notification'

export const isUnread = ({ effectiveStatus, deliveryType }: Notification) =>
  effectiveStatus === NotificationStatus.UNREAD &&
  deliveryType === NotificationDeliveryType.PANEL

/** Something went wrong and nobody has said why yet: Ask DARE can find out. */
export const isProblem = ({
  category,
  actionLabel,
}: Pick<Notification, 'category' | 'actionLabel'>) =>
  !actionLabel &&
  (category === NotificationCategory.WARNING ||
    category === NotificationCategory.DESTRUCTIVE)

/** It waits for the user, who has neither dealt with it nor set it aside. */
export const needsUser = (news: Notification) =>
  isUnread(news) &&
  news.progress === null &&
  (isProblem(news) || news.actionLabel !== '')

/** A link to one tab of a page is not followed by being on that page. */
export const leadsTo = (news: Notification, pathname: string) =>
  news.actionUrl === pathname

/** A chat waits for an answer and closes this itself once it has one: opening the
 * chat is no answer. */
export const isAskedByChat = ({ actionUrl, actionLabel }: Notification) =>
  actionLabel !== '' && !!actionUrl?.startsWith('/conversation/')

const markRead = (state: NotificationState, ids: number[]) => {
  for (const notification of state.notifications) {
    if (!ids.includes(notification.id)) continue
    notification.status = NotificationStatus.READ
    notification.effectiveStatus = NotificationStatus.READ
  }
}

export const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    /** New news, or later news about something already listed. */
    notificationReceived(state, action: PayloadAction<Notification>) {
      const received = action.payload
      state.listed = state.listed.filter((id) => id !== received.id)
      state.arrived.push(received.id)
      state.notifications = [
        received,
        ...state.notifications.filter(({ id }) => id !== received.id),
      ]
    },
    jobPopped(state, action: PayloadAction<number>) {
      state.poppedJobs.push(action.payload)
    },
    newsListed(state, action: PayloadAction<number[]>) {
      state.listed = [...new Set([...state.listed, ...action.payload])]
    },
    listedSettled(state) {
      state.listed = []
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state, { meta }) => {
        state.listRequest = meta.requestId
        state.arrived = []
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.listRequest) return
        const { notifications, arrived, listed } = state
        const newer = notifications.filter(({ id }) => arrived.includes(id))
        state.notifications = [
          ...newer,
          ...action.payload.filter(({ id }) => !arrived.includes(id)),
        ]
        // Later news can take the place of what the user has seen.
        const saidAt = new Map(
          notifications.map(({ id, createdAt }) => [id, createdAt])
        )
        state.listed = listed.filter((id) =>
          state.notifications.some(
            (news) => news.id === id && news.createdAt === saidAt.get(id)
          )
        )
      })
      // Shown at once; the next fetch corrects it if it could not be saved.
      .addCase(markNewsAsReadThunk.pending, (state, action) => {
        markRead(state, action.meta.arg)
      })
      // A list that was on its way may still have said unread.
      .addCase(markNewsAsReadThunk.fulfilled, (state, action) => {
        markRead(state, action.meta.arg)
      })
      // Asking about news deals with it, on the server as well.
      .addCase(assistantEventReceived, (state, { payload }) => {
        if (payload.type === 'assistant_turn_started' && payload.question.news)
          markRead(state, [payload.question.news.id])
      })
  },
})

export const { notificationReceived, jobPopped, newsListed, listedSettled } =
  notificationSlice.actions

export default notificationSlice.reducer
