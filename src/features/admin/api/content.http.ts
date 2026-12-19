import { API_BASE_URL } from '@/config/env'
import { adminHttp } from '@/features/admin-moderation/api/http-client'
import type {
  AdminCommentItem,
  AdminCommentListParams,
  AdminPostDetail,
  AdminPostListItem,
  AdminPostListParams,
  AuditLog,
  ContentActionResponse,
  Paginated,
  RequestOptions,
  SpikeKeywordItem,
  TrendingKeywordItem,
  Uuid,
} from '@/features/admin-moderation/lib/types'
import { authEvents } from '@/features/auth/lib/auth-events'
import { createHttpClient } from '@/lib/http-client'

const trendingHttp = createHttpClient({
  baseURL: `${API_BASE_URL}/trending`,
  withCredentials: true,
  timeout: 15_000,
  onUnauthorized: () => authEvents.emit('unauthorized'),
})

export type ContentModerationVerb = 'hide' | 'restore' | 'remove'

export const httpContentService = {
  listPosts(
    params?: AdminPostListParams,
    opts?: RequestOptions,
  ): Promise<Paginated<AdminPostListItem>> {
    return adminHttp
      .get<Paginated<AdminPostListItem>>('/content/posts', {
        params,
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  getPostDetail(postId: Uuid, opts?: RequestOptions): Promise<AdminPostDetail> {
    return adminHttp
      .get<AdminPostDetail>(`/content/posts/${postId}`, { signal: opts?.signal })
      .then((r) => r.data)
  },

  listPostComments(
    postId: Uuid,
    params?: AdminCommentListParams,
    opts?: RequestOptions,
  ): Promise<Paginated<AdminCommentItem>> {
    return adminHttp
      .get<Paginated<AdminCommentItem>>(`/content/posts/${postId}/comments`, {
        params,
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  getPostAuditLogs(postId: Uuid, opts?: RequestOptions): Promise<AuditLog[]> {
    return adminHttp
      .get<AuditLog[]>(`/content/posts/${postId}/audit-logs`, { signal: opts?.signal })
      .then((r) => r.data)
  },

  moderatePost(
    postId: Uuid,
    action: ContentModerationVerb,
    reason: string,
  ): Promise<ContentActionResponse> {
    return adminHttp
      .post<ContentActionResponse>(`/content/posts/${postId}/${action}`, { reason })
      .then((r) => r.data)
  },

  moderateComment(
    commentId: Uuid,
    action: ContentModerationVerb,
    reason: string,
  ): Promise<ContentActionResponse> {
    return adminHttp
      .post<ContentActionResponse>(`/content/comments/${commentId}/${action}`, { reason })
      .then((r) => r.data)
  },

  // Lấy từ khóa thịnh hành trực tiếp từ trending-service
  getTrendingKeywords(limit = 10, opts?: RequestOptions): Promise<TrendingKeywordItem[]> {
    return trendingHttp
      .get<TrendingKeywordItem[]>('/keywords', {
        params: { limit },
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  getTrendingSpikes(limit = 10, opts?: RequestOptions): Promise<SpikeKeywordItem[]> {
    return trendingHttp
      .get<SpikeKeywordItem[]>('/spikes', {
        params: { limit },
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  refreshTrending(): Promise<{ message: string }> {
    return trendingHttp.post<{ message: string }>('/refresh').then((r) => r.data)
  },
}
