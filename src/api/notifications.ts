import { baseRequest } from '@/utils/requests'
import { METHOD } from '@/utils/constants/requests'
import {
  Notification,
  NotificationQueryParams,
  PaginatedResponse,
} from '@/redux/types/notification'

export const getNotifications = async (
  params?: NotificationQueryParams
): Promise<PaginatedResponse<Notification>> => {
  const queryParams = new URLSearchParams()
  if (params?.status) queryParams.append('status', params.status)
  if (params?.deliveryType) {
    queryParams.append('delivery_type', params.deliveryType)
  }
  if (params?.category) queryParams.append('category', params.category)

  if (params?.excludeExpired !== undefined) {
    queryParams.append('exclude_expired', params.excludeExpired.toString())
  }
  if (params?.includeRead !== undefined) {
    queryParams.append('include_read', params.includeRead.toString())
  }

  const url = `api/notifications/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`

  return await baseRequest<PaginatedResponse<Notification>>({
    url,
    method: METHOD.GET,
    includeAuthToken: true,
  })
}

export const markAsRead = async (ids: number[]): Promise<void> => {
  await baseRequest({
    url: 'api/notifications/mark-all-read/',
    method: METHOD.POST,
    data: { ids },
    includeAuthToken: true,
  })
}

export const clearNotifications = async (ids: number[]): Promise<void> => {
  await baseRequest({
    url: 'api/notifications/clear-all/',
    method: METHOD.DELETE,
    data: { ids },
    includeAuthToken: true,
  })
}
