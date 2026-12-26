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
  /** Rises with each piece of news that came in while the user was here. */
  arrivals: number
  /** Unread news the sidebar has listed; it is read once the sidebar closes. */
  listed: number[]
}
