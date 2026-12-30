export enum NotificationDeliveryType {
  PANEL = 'panel',
  BANNER = 'banner',
}

export enum NotificationCategory {
  DEFAULT = 'default',
  DESTRUCTIVE = 'destructive',
  SUCCESS = 'success',
  WARNING = 'warning',
  INFO = 'info',
}

export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  ARCHIVED = 'archived',
}

export enum NotificationAction {
  NONE = 'none',
  NAVIGATE = 'navigate',
  DISMISS = 'dismiss',
  ACKNOWLEDGE = 'acknowledge',
}

export interface Notification {
  id: number
  title: string
  message: string
  deliveryType: NotificationDeliveryType
  category: NotificationCategory
  status: NotificationStatus
  effectiveStatus: NotificationStatus
  actionType: NotificationAction
  /** A page of the app, such as /files, or a full web address. */
  actionUrl: string | null
  /** The step only the user can take there, as its button says it, or empty. */
  actionLabel: string
  /** The project it is about, when it is about exactly one. */
  projectId: number | null
  /** Percent done while a long job is still running, otherwise null. */
  progress: number | null
  isBannerNotification: boolean
  isExpired: boolean
  createdAt: string
  readAt: string | null
  effectiveReadAt: string | null
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface NotificationQueryParams {
  status?: NotificationStatus
  deliveryType?: NotificationDeliveryType
  category?: NotificationCategory
  excludeExpired?: boolean
  includeRead?: boolean
}

export interface NotificationState {
  notifications: Notification[]
  /** Running jobs that had their pop-up; the next one is for the result. */
  poppedJobs: number[]
  /** Unread news the sidebar has shown that asks nothing of the user; it is read
   * once the sidebar closes. */
  listed: number[]
  /** What came in since the list was last asked for, and may not be in it. */
  arrived: number[]
  /** The latest request for the list; an earlier one that answers late is stale. */
  listRequest: string | null
}
