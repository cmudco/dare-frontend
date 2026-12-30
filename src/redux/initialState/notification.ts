import { NotificationState } from '../types/notification'

export const initialState: NotificationState = {
  notifications: [],
  poppedJobs: [],
  listed: [],
  arrived: [],
  listRequest: null,
}
