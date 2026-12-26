import {
  createAsyncThunk,
  type ThunkAction,
  type UnknownAction,
} from '@reduxjs/toolkit'
import {
  getNotifications,
  markAsRead,
  clearNotifications,
} from '@/api/notifications'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'
import { jobPopped, notificationReceived } from '@/redux/notificationSlice'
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

// Long enough to read twice; closing or ignoring it leaves it in the bell.
const NEWS_VISIBLE_MS = 12_000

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
  }

export const clearNewsThunk = createAsyncThunk<void, number[]>(
  'notification/clearNews',
  async (ids) => {
    await clearNotifications(ids)
  }
)

const TOAST_TYPES: Record<NotificationCategory, ToastType> = {
  [NotificationCategory.DEFAULT]: 'info',
  [NotificationCategory.INFO]: 'info',
  [NotificationCategory.SUCCESS]: 'success',
  [NotificationCategory.WARNING]: 'error',
  [NotificationCategory.DESTRUCTIVE]: 'error',
}

/** Lists the news and, unless it would only get in the way, pops it up. */
export const receiveNotification =
  (news: Notification): ThunkAction<void, RootState, unknown, UnknownAction> =>
  (dispatch, getState) => {
    dispatch(notificationReceived(news))
    const state = getState()
    const { toasts, addToast } = useToastStore.getState()
    const id = `notification-${news.id}`
    const type = TOAST_TYPES[news.category]
    const isRunning = news.progress !== null

    // One that is open is brought up to date; the rest is about opening a new one.
    if (!toasts.some((toast) => toast.id === id)) {
      const alreadyThere = news.actionUrl === window.location.pathname
      if (
        selectProactiveHelp(state) !== ProactiveHelp.SUGGEST ||
        selectIsAssessmentLocked(state) ||
        selectIsNewsOnScreen(state, news.id) ||
        (alreadyThere && type !== 'error') ||
        (isRunning && state.notification.poppedJobs.includes(news.id))
      )
        return
      if (isRunning) dispatch(jobPopped(news.id))
    }
    addToast({
      id,
      type,
      title: news.title,
      message: news.message,
      link: news.actionUrl ?? undefined,
      progress: news.progress ?? undefined,
      notificationId: news.id,
      duration: NEWS_VISIBLE_MS,
    })
  }
