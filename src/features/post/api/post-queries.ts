import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { getFeed, getMiniMapPreview, getLatestFeed, getFollowingFeed } from './post-api'
import { getLikedPosts, getSavedPosts, getUserPosts } from './post-interaction-api'
import type { PostCursorPage } from '../types/post'

const FEED_PAGE_SIZE = 20
const PROFILE_PAGE_SIZE = 20

export const postKeys = {
  all: ['posts'] as const,
  feed: (radiusKm?: number) =>
    radiusKm !== undefined
      ? ([...postKeys.all, 'feed', radiusKm] as const)
      : ([...postKeys.all, 'feed'] as const),
  miniMap: (lat: number, lng: number) => [...postKeys.all, 'miniMap', lat.toFixed(2), lng.toFixed(2)] as const,
  latestFeed: (radiusKm?: number) =>
    radiusKm !== undefined
      ? ([...postKeys.all, 'feed', 'latest', radiusKm] as const)
      : ([...postKeys.all, 'feed', 'latest'] as const),
  followingFeed: () =>
  [
    ...postKeys.all,
    'feed',
    'following'
  ],
  profile: (userId: string | undefined) => [...postKeys.all, 'profile', userId] as const,
  liked: () => [...postKeys.all, 'liked'] as const,
  saved: () => [...postKeys.all, 'saved'] as const,
  detail: (postId: string) => ['post-detail', postId] as const,
}

function useCursorPosts(
  queryKey: readonly unknown[],
  fetchPage: (cursor: string | undefined) => Promise<PostCursorPage>,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey,
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    getNextPageParam: (lastPage) => lastPage.page.nextCursor || undefined,
    staleTime: 30_000,
  })
}

export function useFeedPosts(
  coordinates?: { latitude: number; longitude: number } | undefined,
  radiusKm?: number,
  lastSeen?: { id?: string; createdAt?: string } | undefined,
) {
  return useInfiniteQuery({
    queryKey: postKeys.feed(radiusKm),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      getFeed({
        cursor: pageParam,
        limit: FEED_PAGE_SIZE,
        coordinates,
        radiusKm,
        lastSeenId: lastSeen?.id,
        lastSeenCreatedAt: lastSeen?.createdAt,
      }),
    getNextPageParam: (lastPage) => lastPage.page.nextCursor || undefined,
    staleTime: 30_000,
    enabled: !!coordinates,
  })
}

export function useLatestFeedPosts(
  coordinates: { latitude: number; longitude: number } | undefined,
  radiusKm?: number,
  lastSeen?: { id?: string; createdAt?: string } | undefined,
) {
  return useInfiniteQuery({
    queryKey: postKeys.latestFeed(radiusKm),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      getLatestFeed({
        cursor: pageParam,
        limit: FEED_PAGE_SIZE,
        coordinates,
        radiusKm,
        lastSeenId: lastSeen?.id,
        lastSeenCreatedAt: lastSeen?.createdAt,
      }),
    getNextPageParam: (lastPage) => lastPage.page.nextCursor || undefined,
    staleTime: 0,
    enabled: false,
  })
}

export function useFollowingPosts(){
  return useInfiniteQuery({
    queryKey: postKeys.followingFeed(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      getFollowingFeed({
        cursor: pageParam,
        limit: FEED_PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => lastPage.page.nextCursor || undefined,
    staleTime: 30_000,
  })
}

export function useUserPosts(userId: string | undefined, enabled = true) {
  return useCursorPosts(
    postKeys.profile(userId),
    (cursor) => {
      if (!userId) throw new Error('User ID is required to fetch profile posts')
      return getUserPosts(userId, { cursor, limit: PROFILE_PAGE_SIZE })
    },
    Boolean(userId) && enabled,
  )
}

export function useLikedPosts(enabled = true) {
  return useCursorPosts(
    postKeys.liked(),
    (cursor) => getLikedPosts({ cursor, limit: PROFILE_PAGE_SIZE }),
    enabled,
  )
}

export function useSavedPosts(enabled = true) {
  return useCursorPosts(
    postKeys.saved(),
    (cursor) => getSavedPosts({ cursor, limit: PROFILE_PAGE_SIZE }),
    enabled,
  )
}

export function useMiniMapPreview(coordinates?: { latitude: number; longitude: number } | null) {
  const lat = coordinates?.latitude ?? 21.0285
  const lng = coordinates?.longitude ?? 105.8542

  return useQuery({
    queryKey: postKeys.miniMap(lat, lng),
    queryFn: ({ signal }) => getMiniMapPreview({ latitude: lat, longitude: lng }, signal),
    staleTime: 60_000,
    gcTime: 300_000,
  })
}
