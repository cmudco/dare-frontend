import { z } from 'zod'
import {
  NotificationAction,
  NotificationCategory,
  NotificationDeliveryType,
  NotificationStatus,
  type Notification,
} from '@/redux/types/notification'

/** The `notification` socket event: the same shape the REST list returns. */
export const NotificationSchema: z.ZodType<Notification> = z.object({
  id: z.number(),
  title: z.string(),
  message: z.string(),
  deliveryType: z.enum(NotificationDeliveryType),
  category: z.enum(NotificationCategory),
  status: z.enum(NotificationStatus),
  effectiveStatus: z.enum(NotificationStatus),
  actionType: z.enum(NotificationAction),
  actionUrl: z.string().nullable(),
  actionLabel: z.string(),
  projectId: z.number().nullable(),
  progress: z.number().nullable(),
  isBannerNotification: z.boolean(),
  isExpired: z.boolean(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
  effectiveReadAt: z.string().nullable(),
})
