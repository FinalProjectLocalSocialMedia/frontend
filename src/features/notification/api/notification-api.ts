import { apiClient } from '@/lib/api-client'
import type {
  FollowStatus,
  NotificationCursorPage,
  UnreadCount,
} from '../types/notification'

export async function getNotifications(
  cursor?: string | null,
  limit = 20,
): Promise<NotificationCursorPage> {
  const response = await apiClient.get<NotificationCursorPage>(
    '/notification/notifications',
    {
      params: {
        cursor: cursor || undefined,
        limit,
      },
    },
  )
  return response.data
}

export async function getUnreadCount(): Promise<UnreadCount> {
  const response = await apiClient.get<UnreadCount>(
    '/notification/notifications/unread-count',
  )
  return response.data
}

export async function markRead(id: string): Promise<UnreadCount> {
  const response = await apiClient.patch<UnreadCount>(`/notification/notifications/${id}/read`)
  return response.data
}

export async function markAllRead(): Promise<UnreadCount> {
  const response = await apiClient.post<UnreadCount>('/notification/notifications/read-all')
  return response.data
}

export async function respondFollowRequest(
  followId: string,
  decision: Exclude<FollowStatus, 'PENDING'>,
): Promise<void> {
  await apiClient.patch(`/user/follow-requests/${followId}`, { decision })
}

export const notificationApi = {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  respondFollowRequest,
}

