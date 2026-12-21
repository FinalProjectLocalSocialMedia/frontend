import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  AdminCommentListParams,
  AdminPostListParams,
  Uuid,
} from '@/features/admin-moderation/lib/types'
import { type ContentModerationVerb, httpContentService } from './content.http'
import { statsKeys } from './stats.queries'

export const contentKeys = {
  all: ['admin', 'content'] as const,
  posts: (params?: AdminPostListParams) => [...contentKeys.all, 'posts', params ?? {}] as const,
  postDetail: (postId: Uuid) => [...contentKeys.all, 'post-detail', postId] as const,
  postComments: (postId: Uuid, params?: AdminCommentListParams) =>
    [...contentKeys.all, 'post-comments', postId, params ?? {}] as const,
  postAuditLogs: (postId: Uuid) => [...contentKeys.all, 'post-audit-logs', postId] as const,
  trendingKeywords: (limit: number) => [...contentKeys.all, 'trending-keywords', limit] as const,
  trendingSpikes: (limit: number) => [...contentKeys.all, 'trending-spikes', limit] as const,
}

const ACTION_SUCCESS_LABELS: Record<ContentModerationVerb, string> = {
  hide: 'Đã ẩn nội dung thành công',
  restore: 'Đã khôi phục nội dung thành công',
  remove: 'Đã gỡ nội dung thành công',
}

export function useAdminPosts(params?: AdminPostListParams) {
  return useQuery({
    queryKey: contentKeys.posts(params),
    queryFn: ({ signal }) => httpContentService.listPosts(params, { signal }),
    placeholderData: keepPreviousData,
  })
}

export function useAdminPostDetail(postId: Uuid | null, enabled = true) {
  return useQuery({
    queryKey: contentKeys.postDetail(postId ?? ''),
    queryFn: ({ signal }) => httpContentService.getPostDetail(postId!, { signal }),
    enabled: Boolean(postId) && enabled,
  })
}

export function useAdminPostComments(
  postId: Uuid | null,
  params?: AdminCommentListParams,
  enabled = true,
) {
  return useQuery({
    queryKey: contentKeys.postComments(postId ?? '', params),
    queryFn: ({ signal }) => httpContentService.listPostComments(postId!, params, { signal }),
    enabled: Boolean(postId) && enabled,
    placeholderData: keepPreviousData,
  })
}

export function useAdminPostAuditLogs(postId: Uuid | null, enabled = true) {
  return useQuery({
    queryKey: contentKeys.postAuditLogs(postId ?? ''),
    queryFn: ({ signal }) => httpContentService.getPostAuditLogs(postId!, { signal }),
    enabled: Boolean(postId) && enabled,
  })
}

export function useModeratePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      postId,
      action,
      reason,
    }: {
      postId: Uuid
      action: ContentModerationVerb
      reason: string
    }) => httpContentService.moderatePost(postId, action, reason),
    onSuccess: (_data, variables) => {
      toast.success(ACTION_SUCCESS_LABELS[variables.action])
      queryClient.invalidateQueries({ queryKey: contentKeys.all })
      queryClient.invalidateQueries({ queryKey: statsKeys.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Không thể thực hiện thao tác lên bài viết')
    },
  })
}

export function useModerateComment(postId?: Uuid) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      commentId,
      action,
      reason,
    }: {
      commentId: Uuid
      action: ContentModerationVerb
      reason: string
    }) => httpContentService.moderateComment(commentId, action, reason),
    onSuccess: (_data, variables) => {
      toast.success(ACTION_SUCCESS_LABELS[variables.action])
      if (postId) {
        queryClient.invalidateQueries({
          queryKey: [...contentKeys.all, 'post-comments', postId],
        })
        queryClient.invalidateQueries({ queryKey: contentKeys.postDetail(postId) })
      }
      queryClient.invalidateQueries({ queryKey: [...contentKeys.all, 'posts'] })
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Không thể thực hiện thao tác lên bình luận')
    },
  })
}

export function useTrendingKeywords(limit = 10) {
  return useQuery({
    queryKey: contentKeys.trendingKeywords(limit),
    queryFn: ({ signal }) => httpContentService.getTrendingKeywords(limit, { signal }),
  })
}

export function useTrendingSpikes(limit = 10) {
  return useQuery({
    queryKey: contentKeys.trendingSpikes(limit),
    queryFn: ({ signal }) => httpContentService.getTrendingSpikes(limit, { signal }),
  })
}

export function useRefreshTrending() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => httpContentService.refreshTrending(),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã làm mới từ khoá thịnh hành')
      queryClient.invalidateQueries({ queryKey: [...contentKeys.all, 'trending-keywords'] })
      queryClient.invalidateQueries({ queryKey: [...contentKeys.all, 'trending-spikes'] })
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Không thể làm mới từ khoá thịnh hành')
    },
  })
}
