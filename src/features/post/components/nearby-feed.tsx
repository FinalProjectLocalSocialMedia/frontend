import { MapPin, Radar } from "lucide-react"
import { Spinner } from '@/components/ui/spinner'
import { PostCard } from '@/features/post/components/post-card'
import { Button } from '@/components/ui/button'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { MAP_CONFIG } from '@/features/map/lib/map-config'
import type { RadiusKm } from '@/features/map/lib/types'
import { useCreatePost } from "@/components/layout/create-post-context"
import { useEffect, useState } from "react"
import { InfiniteData, useQueryClient } from "@tanstack/react-query"
import { PostCursorPage } from "../types/post"
import { postKeys, useFeedPosts, useLatestFeedPosts } from "../api/post-queries"
import { useFeedSSE } from "../hooks/use-feed-sse"
import { useInfiniteScroll } from "../hooks/use-infinite-scroll"
import { GeoPoint } from "../types/geo-point"
import { LatestFeed } from "./latest-feed"


export const NearbyFeed = ({
    gpsPosition,
    radiusKm,
    onRadiusChange,
    activeTab,
    userLocation,
    isLoadingGps,
    gpsError,
    requestGps,
}: {
    gpsPosition: GeoPoint | null
    radiusKm: RadiusKm
    onRadiusChange?: (nextRadius: RadiusKm) => void
    activeTab: string
    userLocation: any
    isLoadingGps: boolean
    gpsError: boolean
    requestGps: () => void
}) => {

    const openCreate = useCreatePost()
    const [lastSeen, setLastSeen] = useState<{ id?: string; createdAt?: string } | undefined>(undefined)

    const feed = useFeedPosts(
        gpsPosition ? { latitude: gpsPosition.latitude, longitude: gpsPosition.longitude } : undefined,
        radiusKm,
        lastSeen,
    )
    

    const sentinelRef = useInfiniteScroll({
        enabled: activeTab === 'nearby' && !!feed.hasNextPage && !feed.isFetchingNextPage,
        onLoadMore: () => void feed.fetchNextPage(),
    })


    const posts = feed.data?.pages.flatMap((page) => page.items) ?? []


    useEffect(() => {
        if (!posts.length || lastSeen) return

        const firstPost = posts[0]

        setLastSeen({
            id: firstPost.id,
            createdAt: firstPost.createdAt,
        })
    }, [posts, lastSeen])



    console.log('lastSeen:', lastSeen)

    

    

    const radiusItems = Object.fromEntries(
        MAP_CONFIG.RADIUS_OPTIONS_KM.map((r) => [String(r), `${r} km`]),
    )

    useEffect(() => {
        setLastSeen(undefined)
    }, [radiusKm])

    return (
        <>
            <div className="w-full rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-primary/[0.02]">
                <div className="flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={openCreate}
                        className="flex-1 min-w-0 text-left text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                        Có gì đang diễn ra quanh bạn?
                    </button>

                    {onRadiusChange && (
                        <div className="flex items-center gap-1.5 shrink-0">
                            <Radar className="size-3.5 text-muted-foreground hidden sm:block" />
                            <Select
                                value={String(radiusKm)}
                                onValueChange={(val) => {
                                    if (!val) return
                                    const next = Number(val) as RadiusKm
                                    if (MAP_CONFIG.RADIUS_OPTIONS_KM.includes(next)) {
                                        onRadiusChange(next)
                                    }
                                }}
                                items={radiusItems}
                            >
                                <SelectTrigger
                                    aria-label="Bán kính tìm bài viết"
                                    className="h-8 w-[92px] text-xs font-medium"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent align="end">
                                    {MAP_CONFIG.RADIUS_OPTIONS_KM.map((r) => (
                                        <SelectItem key={r} value={String(r)} className="text-xs">
                                            {r} km
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={openCreate}
                    className="mt-2 flex w-full items-center gap-2 text-left text-lg font-semibold focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none cursor-pointer"
                >
                    <MapPin className="size-5 shrink-0 text-primary" />
                    <span className="truncate">
                        {userLocation.isLoading || isLoadingGps ? (
                            'Đang tải...'
                        ) : (
                            userLocation.data?.placeName ?? userLocation.data?.formattedAddress
                        )}
                    </span>
                </button>
            </div>

            {gpsError && (
              <div
                role="status"
                className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Không truy cập được vị trí của bạn để hiện bài viết gần đây
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Hãy cấp quyền truy cập vị trí trên trình duyệt để xem các bài viết xung quanh bạn.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={requestGps}
                  disabled={isLoadingGps}
                  className="shrink-0 self-start sm:self-center"
                >
                  {isLoadingGps ? 'Đang thử lại...' : 'Thử lại'}
                </Button>
              </div>
            )}
            
            <LatestFeed
                gpsPosition={gpsPosition}
                lastSeen={lastSeen}
                setLastSeen={setLastSeen}
                radiusKm={radiusKm}
            />

            <div className="mt-5 flex flex-col gap-4">
                {posts.map((post) => (
                    <PostCard
                        key={post.id}
                        post={{
                            ...post,
                            likeCount: post.likeCount ?? 0,
                            commentCount: post.commentCount ?? 0,
                        }}
                    />
                ))}

                {feed.isPending && !gpsError && (
                    <div role="status" className="flex justify-center py-12">
                        <Spinner />
                        <span className="sr-only">Đang tải bảng tin</span>
                    </div>
                )}

                {feed.isError && !feed.data && (
                    <div role="alert" className="rounded-2xl border border-destructive/30 bg-card p-5">
                        <p className="text-sm text-destructive">{feed.error.message}</p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-3"
                            onClick={() => void feed.refetch()}
                        >
                            Thử lại
                        </Button>
                    </div>
                )}

                {!feed.isPending && !feed.isError && posts.length === 0 && (
                    <p className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">
                        Chưa có bài viết nào quanh đây.
                    </p>
                )}

                {feed.isFetchNextPageError && (
                    <p role="alert" className="text-center text-sm text-destructive">
                        Không thể tải thêm bài viết. Vui lòng thử lại.
                    </p>
                )}



                {feed.hasNextPage && (
                    <Button
                        variant="outline"
                        onClick={() => void feed.fetchNextPage()}
                        disabled={feed.isFetchingNextPage}
                        className="self-center"
                    >
                        {feed.isFetchingNextPage ? (
                            <>
                                <Spinner /> Đang tải thêm...
                            </>
                        ) : feed.isFetchNextPageError ? (
                            'Thử tải lại'
                        ) : (
                            'Xem thêm'
                        )}
                    </Button>
                )}
                <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />
            </div>
        </>
    )
}


