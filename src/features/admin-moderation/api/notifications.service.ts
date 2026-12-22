import type {
  AppNotification,
  NotificationType,
  Paginated,
  RequestOptions,
  Uuid,
} from '../lib/types'
import { httpNotificationsService } from './notifications.http'

export type NotificationListParams = {
  unreadOnly?: boolean
  type?: NotificationType
  page?: number
  pageSize?: number
}

export interface NotificationsService {
  list(p?: NotificationListParams, o?: RequestOptions): Promise<Paginated<AppNotification>>
  unreadCount(o?: RequestOptions): Promise<number>
  markRead(ids: Uuid[] | 'all', o?: RequestOptions): Promise<void>
}

export const notificationsService: NotificationsService = httpNotificationsService
