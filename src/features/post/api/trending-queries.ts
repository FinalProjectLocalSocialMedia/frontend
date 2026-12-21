import { useQuery } from '@tanstack/react-query'
import {
  getTrendingKeywords,
  getTrendingPosts,
  getTrendingSpikes,
  type GetTrendingKeywordsParams,
  type GetTrendingPostsParams,
} from './trending-api'

export const trendingKeys = {
  all: ['trending'] as const,
  posts: (params?: GetTrendingPostsParams) => [...trendingKeys.all, 'posts', params] as const,
  keywords: (params?: GetTrendingKeywordsParams) => [...trendingKeys.all, 'keywords', params] as const,
  spikes: (limit?: number) => [...trendingKeys.all, 'spikes', limit ?? 20] as const,
}

export function useTrendingPostsQuery(params?: GetTrendingPostsParams, enabled = true) {
  return useQuery({
    queryKey: trendingKeys.posts(params),
    queryFn: () => getTrendingPosts(params),
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    enabled,
  })
}

export function useTrendingKeywordsQuery(params?: GetTrendingKeywordsParams, enabled = true) {
  return useQuery({
    queryKey: trendingKeys.keywords(params),
    queryFn: () => getTrendingKeywords(params),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    enabled,
  })
}

export function useTrendingSpikesQuery(limit = 20, enabled = true) {
  return useQuery({
    queryKey: trendingKeys.spikes(limit),
    queryFn: () => getTrendingSpikes(limit),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    enabled,
  })
}
