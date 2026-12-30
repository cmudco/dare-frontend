import {
  createAsyncThunk,
  type ThunkAction,
  type UnknownAction,
} from '@reduxjs/toolkit'
import { getNotifications, markAsRead } from '@/api/notifications'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'
import {
  isAskedByChat,
  isProblem,
  isUnread,
  jobPopped,
  leadsTo,
  listedSettled,
  needsUser,
  notificationReceived,
} from '@/redux/notificationSlice'
import { selectIsNewsOnScreen } from '@/redux/hubSelectors'
import type { RootState } from '@/redux/store'
import { selectProactiveHelp } from '@/redux/suggestionSlice'
import {
  Notification,
  NotificationCategory,
  NotificationQueryParams,
} from '@/redux/types/notification'
import { useToastStore, type ToastType } from '@/stores/ui/toastStore'
import { ProactiveHelp } from '@/utils/constants/suggestion'

// Long enough to read twice; closing or ignoring it leaves it in Ask DARE.
const NEWS_VISIBLE_MS = 12_000
const GOOD_NEWS_VISIBLE_MS = 6_000

export const fetchNotifications = createAsyncThunk<
  Notification[],
  NotificationQueryParams | void,
  { rejectValue: string }
>('notification/fetchNotifications', async (params, thunkAPI) => {
  try {
    const response = await getNotifications(params || undefined)
    return response.results
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})
export const markNewsAsReadThunk = createAsyncThunk<void, number[]>(
  'notification/markNewsAsRead',
  async (ids) => {
    await markAsRead(ids)
  }
)

/** The sidebar closes: what it listed is no longer new. */
export const newsSeen =
  (): ThunkAction<void, RootState, unknown, UnknownAction> =>
  (dispatch, getState) => {
    const { listed } = getState().notification
    if (listed.length > 0) void dispatch(markNewsAsReadThunk(listed))
    dispatch(listedSettled())
  }

const TOAST_TYPES: Record<NotificationCategory, ToastType> = {
  [NotificationCategory.DEFAULT]: 'info',
  [NotificationCategory.INFO]: 'info',
  [NotificationCategory.SUCCESS]: 'success',
  [NotificationCategory.WARNING]: 'error',
  [NotificationCategory.DESTRUCTIVE]: 'error',
}

/** The user takes the step the news names, which deals with it. */
export const newsOpened =
  (id: number): ThunkAction<void, RootState, unknown, UnknownAction> =>
  (dispatch, getState) => {
    const news = getState().notification.notifications.find(
      (item) => item.id === id
    )
    if (news && !isAskedByChat(news)) void dispatch(markNewsAsReadThunk([id]))
  }

/** The user is looking at what the news says went well: that is having read it. */
export const readNewsAbout =
  (pathname: string): ThunkAction<void, RootState, unknown, UnknownAction> =>
  (dispatch, getState) => {
    const ids = getState()
      .notification.notifications.filter(
        (news) => isUnread(news) && !needsUser(news) && leadsTo(news, pathname)
      )
      .map(({ id }) => id)
    if (ids.length > 0) void dispatch(markNewsAsReadThunk(ids))
  }

/** Lists what came before the user was here, some of it about the page they open. */
export const catchUpOnNews =
  (): ThunkAction<Promise<void>, RootState, unknown, UnknownAction> =>
  async (dispatch) => {
    await dispatch(fetchNotifications({ includeRead: true }))
    dispatch(readNewsAbout(window.location.pathname))
  }

/** Lists the news and, unless it would only get in the way, pops it up. */
export const receiveNotification =
  (news: Notification): ThunkAction<void, RootState, unknown, UnknownAction> =>
  (dispatch, getState) => {
    dispatch(notificationReceived(news))
    const state = getState()
    const { toasts, addToast, removeToast } = useToastStore.getState()
    const id = `notification-${news.id}`
    const isRunning = news.progress !== null

    // Dealt with in the meantime, here or on the server.
    if (!isRunning && !isUnread(news)) return removeToast(id)

    // One that is open is brought up to date; the rest is about opening a new one.
    if (!toasts.some((toast) => toast.id === id)) {
      const alreadyThere = leadsTo(news, window.location.pathname)
      if (alreadyThere && !isRunning && !needsUser(news))
        return dispatch(readNewsAbout(window.location.pathname))
      if (
        selectProactiveHelp(state) !== ProactiveHelp.SUGGEST ||
        selectIsAssessmentLocked(state) ||
        selectIsNewsOnScreen(state, news.id) ||
        (alreadyThere && !isProblem(news)) ||
        (isRunning && state.notification.poppedJobs.includes(news.id))
      )
        return
      if (isRunning) dispatch(jobPopped(news.id))
    }
    addToast({
      id,
      type: TOAST_TYPES[news.category],
      title: news.title,
      message: news.message,
      link: news.actionUrl ?? undefined,
      actionLabel: news.actionLabel || undefined,
      progress: news.progress ?? undefined,
      notificationId: news.id,
      duration: needsUser(news) ? NEWS_VISIBLE_MS : GOOD_NEWS_VISIBLE_MS,
    })
  }
