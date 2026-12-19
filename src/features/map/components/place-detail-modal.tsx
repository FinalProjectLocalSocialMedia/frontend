import { useMemo, useState, useTransition } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Flame,
  Hash,
  MapPin,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { normalizeTrendingKeyword } from '@/features/post/api/trending-api'
import {
  useTrendingKeywordsQuery,
  useTrendingPostsQuery,
  useTrendingSpikesQuery,
} from '@/features/post/api/trending-queries'
import type { SpikeKeywordDto } from '@/features/post/types/trending'
import { usePlaceDetailQuery } from '../api/map.queries'
import { formatLocationType } from '../lib/labels'
import type { PlaceCounts, PostSort, StatsWindow, TimeFilterValue } from '../lib/types'
import { PostCardCompact } from './post-card-compact'
import { TimeFilter } from './time-filter'
import { MapSidePanel } from './map-side-panel'

export type PlaceDetailModalProps = {
  /** ID địa điểm được chọn hoặc null khi đóng */
  placeId: string | null
  /** Trạng thái mở của panel */
  isOpen: boolean
  /** Callback khi đóng panel */
  onClose: () => void
  /** Cửa sổ thời gian đang chọn trên bản đồ (mặc định 7d) */
  statsWindow?: StatsWindow
}

function formatWindowPostSummary(
  counts: PlaceCounts,
  statsWindow: StatsWindow = '7d',
  timeFilter?: TimeFilterValue,
  filteredTotal?: number,
): string {
  if (timeFilter?.kind === 'preset') {
    if (timeFilter.preset === '1d') {
      return `${counts.last1d} bài viết mới trong 24 giờ qua`
    }
    if (timeFilter.preset === '7d') {
      return `${counts.last7d} bài viết mới trong tuần qua`
    }
    if (timeFilter.preset === '30d') {
      return `${counts.last30d} bài viết mới trong 30 ngày qua`
    }
    if (timeFilter.preset === '3h') {
      const cnt = filteredTotal ?? counts.last1d
      return `${cnt} bài viết mới trong 3 giờ qua`
    }
  }

  if (timeFilter?.kind === 'date') {
    const [year, month, day] = timeFilter.date.split('-')
    const dateLabel = year && month && day ? `${day}/${month}/${year}` : timeFilter.date
    return `${filteredTotal ?? 0} bài viết trong ngày ${dateLabel}`
  }

  if (statsWindow === '1d') {
    return `${counts.last1d} bài viết mới trong 24 giờ qua`
  }
  if (statsWindow === '30d') {
    return `${counts.last30d} bài viết mới trong 30 ngày qua`
  }
  return `${counts.last7d} bài viết mới trong tuần qua`
}

/**
 * Panel hiển thị chi tiết địa điểm (PlaceDetailModal) theo mục 6.4 và 6.4b (PHA 3B / M17).
 * - Sử dụng khung MapSidePanel thuần Tailwind, không có overlay hay backdrop
 * - Bản đồ phía sau và bên cạnh vẫn thao tác kéo, phóng to/thu nhỏ, click marker bình thường
 * - Tên địa điểm là nút bấm điều hướng tới trang /search?locationId=...&locationName=...
 * - Chip chủ đề xu hướng điều hướng tới /search?topic=...&locationId=...&locationName=...
 * - Bảng 3 ô thống kê số bài (1 ngày · 7 ngày · 30 ngày) và mốc bài mới nhất
 * - Bộ lọc thời gian TimeFilter và chuyển đổi sắp xếp Xu hướng / Mới nhất
 * - Danh sách bài viết dạng PostCardCompact phân trang, tối ưu bố cục 1 cột không có thanh cuộn ngang
 */
export function PlaceDetailModal({
  placeId,
  isOpen,
  onClose,
  statsWindow = '7d',
}: PlaceDetailModalProps) {
  const navigate = useNavigate()
  const [, startTransition] = useTransition()

  // State bộ lọc thời gian và thứ tự sắp xếp của bài viết
  const [timeFilter, setTimeFilter] = useState<TimeFilterValue>({ kind: 'all' })
  const [sort, setSort] = useState<PostSort>('TRENDING')
  const [page, setPage] = useState(1)

  // Truy vấn hợp nhất chi tiết địa điểm (place + counts) và danh sách bài viết trong 1 request
  const {
    data: placeDetail,
    isLoading: isLoadingDetail,
    isFetching: isFetchingPosts,
    isError: isDetailError,
    refetch: refetchDetail,
  } = usePlaceDetailQuery(
    {
      placeId: placeId || '',
      time: timeFilter,
      sort,
      page: 1,
      pageSize: page * 10,
      includeSummary: true,
    },
    Boolean(placeId && isOpen),
  )

  const summary = useMemo(() => {
    if (!placeDetail?.place || !placeDetail?.counts) return undefined
    return {
      place: placeDetail.place as typeof placeDetail.place & { description?: string | null },
      counts: placeDetail.counts,
      trendingTopics: [] as Array<{ name: string; postCount: number }>,
    }
  }, [placeDetail])

  const postsData = placeDetail?.posts
  const isLoadingSummary = isLoadingDetail && !summary
  const isSummaryError = isDetailError && !summary
  const refetchSummary = refetchDetail
  const isLoadingPosts = isLoadingDetail && !postsData
  const isPostsError = isDetailError
  const refetchPosts = refetchDetail

  // Truy vấn từ khoá & bài viết thịnh hành tại chính địa điểm từ trending-service
  const { data: placeTrendingKeywords } = useTrendingKeywordsQuery(
    { locationId: placeId || undefined, limit: 8 },
    Boolean(placeId && isOpen),
  )

  const {
    data: rawPlaceTrendingPosts,
    isLoading: isLoadingTrendingPosts,
  } = useTrendingPostsQuery(
    { locationId: placeId || undefined, limit: 10 },
    Boolean(placeId && isOpen),
  )

  const { data: activeSpikes } = useTrendingSpikesQuery(30, Boolean(placeId && isOpen))

  const spikeMap = useMemo(() => {
    const map = new Map<string, SpikeKeywordDto>()
    if (!activeSpikes) return map
    for (const s of activeSpikes) {
      const key = normalizeTrendingKeyword(s.keyword)
      if (key) map.set(key, s)
    }
    return map
  }, [activeSpikes])

  // Gộp chủ đề từ PlaceSummary và từ khoá thịnh hành từ trending-service (loại trùng theo tên chuẩn hoá)
  const mergedTrendingTags = useMemo(() => {
    const seen = new Set<string>()
    const result: Array<{
      name: string
      countLabel?: string
      spike?: SpikeKeywordDto
    }> = []

    if (placeTrendingKeywords) {
      for (const kw of placeTrendingKeywords) {
        const clean = kw.keyword.replace(/^#+/, '').trim()
        const norm = normalizeTrendingKeyword(clean)
        if (!clean || !norm || seen.has(norm)) continue
        seen.add(norm)
        result.push({
          name: clean,
          spike: spikeMap.get(norm),
        })
      }
    }

    if (summary?.trendingTopics) {
      for (const topic of summary.trendingTopics) {
        const clean = topic.name.replace(/^#+/, '').trim()
        const norm = normalizeTrendingKeyword(clean)
        if (!clean || !norm) continue
        if (seen.has(norm)) {
          const existing = result.find((item) => normalizeTrendingKeyword(item.name) === norm)
          if (existing && !existing.countLabel) {
            existing.countLabel = String(topic.postCount)
          }
          continue
        }
        seen.add(norm)
        result.push({
          name: clean,
          countLabel: String(topic.postCount),
          spike: spikeMap.get(norm),
        })
      }
    }

    // Đưa từ khoá đang Spike lên đầu
    return result.sort((a, b) => (b.spike ? 1 : 0) - (a.spike ? 1 : 0)).slice(0, 10)
  }, [placeTrendingKeywords, summary?.trendingTopics, spikeMap])

  // Chỉ giữ bài viết thịnh hành thực sự thuộc địa điểm hiện tại (tránh fallback global từ trending-service)
  const placeTrendingPosts = useMemo(() => {
    if (!rawPlaceTrendingPosts || !placeId) return []
    return rawPlaceTrendingPosts.filter((p) => p.locationId === placeId)
  }, [rawPlaceTrendingPosts, placeId])

  // Xử lý điều hướng khi bấm vào tên địa điểm: tới /search?locationId=...&locationName=...
  const handlePlaceNameClick = (locId: string, locName: string) => {
    startTransition(() => {
      navigate(
        `/search?locationId=${encodeURIComponent(locId)}&locationName=${encodeURIComponent(locName)}`,
      )
    })
  }

  // Xử lý điều hướng khi bấm vào từ khoá/chủ đề xu hướng: bỏ dấu '#' ở đầu trước khi sang /search
  const handleSelectTopic = (topicName: string) => {
    if (!summary?.place) return
    const { place } = summary
    const cleanTopic = topicName.replace(/^#+/, '').trim()
    startTransition(() => {
      navigate(
        `/search?q=${encodeURIComponent(cleanTopic)}&locationId=${encodeURIComponent(place.id)}&locationName=${encodeURIComponent(place.name)}`,
      )
    })
  }

  // Hiển thị khung chờ Skeleton khi đang tải dữ liệu tóm tắt
  const renderLoadingSkeleton = () => (
    <div className="flex flex-col gap-4">
      <div className="space-y-2">
        <Skeleton className="h-6 w-3/4 rounded-md" />
        <Skeleton className="h-4 w-1/3 rounded-md" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
      <div className="space-y-3 pt-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    </div>
  )

  // Hiển thị thông báo lỗi khi không thể tải dữ liệu địa điểm
  const renderError = () => (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <p className="text-sm font-medium text-destructive">
        Không thể tải thông tin địa điểm
      </p>
      <Button variant="outline" size="sm" onClick={() => refetchSummary()}>
        <RefreshCw className="size-3.5 mr-1.5" />
        Thử lại
      </Button>
    </div>
  )

  return (
    <MapSidePanel
      isOpen={isOpen}
      onClose={onClose}
      title="Chi tiết địa điểm"
      ariaLabel="Chi tiết địa điểm"
    >
      {isLoadingSummary ? (
        renderLoadingSkeleton()
      ) : isSummaryError || !summary ? (
        renderError()
      ) : (
        <div className="flex flex-col gap-4 w-full min-w-0 overflow-x-hidden">
          {/* 1. Phần đầu: Tên địa điểm dạng nút bấm điều hướng và loại địa điểm */}
          <div className="flex flex-col gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => handlePlaceNameClick(summary.place.id, summary.place.name)}
              aria-label={`Xem tất cả bài viết ở ${summary.place.name}`}
              className="group flex items-start gap-2 text-left font-bold text-lg text-foreground hover:text-primary transition-colors cursor-pointer min-w-0"
            >
              <MapPin className="size-5 text-primary shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
              <span className="break-words underline-offset-4 group-hover:underline leading-snug">
                {summary.place.name}
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <Badge variant="secondary" className="text-[11px] font-medium shrink-0">
                {formatLocationType(summary.place.locationType)}
              </Badge>
              {summary.place.description && (
                <span className="text-xs text-muted-foreground line-clamp-1 break-words">
                  {summary.place.description}
                </span>
              )}
            </div>
          </div>

          {/* 2. Dòng thông báo số lượng bài viết trong time window được chọn (mặc định 7 ngày) */}
          <div className="rounded-xl border border-border/60 bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
            <span className="font-semibold text-foreground">
              {formatWindowPostSummary(
                summary.counts,
                statsWindow,
                timeFilter,
                postsData?.total,
              )}
            </span>
          </div>

          {/* 3. Từ khoá & chủ đề thịnh hành tại địa điểm (kết hợp PlaceSummary + trending-service + Spike) */}
          {mergedTrendingTags.length > 0 && (
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <TrendingUp className="size-3.5 text-primary shrink-0" />
                <span>Từ khoá &amp; chủ đề nổi bật</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mergedTrendingTags.map((tag) => (
                  <button
                    key={tag.name}
                    type="button"
                    onClick={() => handleSelectTopic(tag.name)}
                    title={
                      tag.spike
                        ? `🔥 Đang bùng phát (×${tag.spike.ratio}) — Nhấn để xem bài viết`
                        : `Xem bài viết với #${tag.name}`
                    }
                    className={`group inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium shadow-2xs transition-all active:scale-95 cursor-pointer max-w-full ${
                      tag.spike
                        ? 'border-red-500/60 bg-gradient-to-r from-red-50 to-orange-50 text-red-900 hover:border-red-500 dark:from-red-950/60 dark:to-orange-950/50 dark:text-red-200'
                        : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-primary'
                    }`}
                  >
                    {tag.spike ? (
                      <Flame className="size-3 text-red-500 shrink-0 animate-pulse" />
                    ) : (
                      <Hash className="size-3 text-muted-foreground group-hover:text-primary shrink-0" />
                    )}
                    <span className="truncate max-w-[120px]">{tag.name}</span>
                    {tag.countLabel && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold shrink-0 ${
                          tag.spike
                            ? 'bg-red-500/15 text-red-700 dark:text-red-200'
                            : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
                        }`}
                      >
                        {tag.countLabel}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Thanh công cụ lọc thời gian và chuyển đổi sắp xếp bài viết */}
          <div className="border-t border-border/50 pt-3 flex flex-wrap items-center justify-between gap-2 min-w-0">
            <TimeFilter
              value={timeFilter}
              onChange={(val) => {
                setTimeFilter(val)
                setPage(1)
              }}
            />

            <div className="flex items-center gap-1 rounded-lg border border-border/70 p-0.5 bg-muted/30">
              <Button
                variant={sort === 'TRENDING' ? 'default' : 'ghost'}
                size="xs"
                onClick={() => {
                  setSort('TRENDING')
                  setPage(1)
                }}
                className="h-7 gap-1 px-2 text-xs font-medium cursor-pointer"
              >
                <Flame className="size-3" />
                Xu hướng
              </Button>
              <Button
                variant={sort === 'NEWEST' ? 'default' : 'ghost'}
                size="xs"
                onClick={() => {
                  setSort('NEWEST')
                  setPage(1)
                }}
                className="h-7 gap-1 px-2 text-xs font-medium cursor-pointer"
              >
                <Sparkles className="size-3" />
                Mới nhất
              </Button>
            </div>
          </div>

          {/* 5. Danh sách bài viết tại địa điểm (tab Xu hướng ưu tiên bài từ trending-service) */}
          <div className="flex flex-col gap-3 pb-6 w-full min-w-0">
            {sort === 'TRENDING' && timeFilter.kind === 'all' && isLoadingTrendingPosts ? (
              <div className="space-y-3">
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
              </div>
            ) : sort === 'TRENDING' && timeFilter.kind === 'all' && placeTrendingPosts.length > 0 ? (
              <div className="flex flex-col gap-2 min-w-0">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-900 dark:text-orange-200">
                    <Flame className="size-3.5 text-orange-500 shrink-0" />
                    <span>Bài viết đang thịnh hành tại đây</span>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-orange-500/30 text-[10px] text-orange-700 dark:text-orange-300"
                  >
                    Top {placeTrendingPosts.length}
                  </Badge>
                </div>

                <div className="flex flex-col gap-2">
                  {placeTrendingPosts.map((post, idx) => (
                    <button
                      key={post.postId}
                      type="button"
                      onClick={() =>
                        startTransition(() => {
                          navigate(`/posts/${post.postId}`)
                        })
                      }
                      className="group flex items-start justify-between gap-2 rounded-xl border border-border/70 bg-card p-3 text-left transition-colors hover:border-orange-500/40 hover:bg-orange-500/5 cursor-pointer min-w-0"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="font-bold text-orange-600 dark:text-orange-400">
                            #{idx + 1}
                          </span>
                          <span className="truncate font-semibold text-foreground">
                            {post.authorName || 'Người dùng'}
                          </span>
                          <span className="text-[11px]">· {post.score} điểm</span>
                        </div>
                        <p className="line-clamp-3 text-xs text-muted-foreground leading-relaxed break-words">
                          {post.content || '(Bài viết có hình ảnh/video)'}
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground/70 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:text-orange-500" />
                    </button>
                  ))}
                </div>
              </div>
            ) : isLoadingPosts ? (
              <div className="space-y-3">
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
              </div>
            ) : isPostsError ? (
              <div className="py-6 text-center text-xs text-destructive">
                Không thể tải danh sách bài viết.
                <Button
                  variant="link"
                  size="xs"
                  onClick={() => refetchPosts()}
                  className="ml-1 text-xs cursor-pointer"
                >
                  Thử lại
                </Button>
              </div>
            ) : (postsData?.items || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                Chưa có bài viết trong khoảng thời gian này
              </div>
            ) : (
              <>
                {(postsData?.items || []).map((post) => (
                  <PostCardCompact
                    key={post.id}
                    post={post}
                    onClick={() => {
                      /* Giữ trạng thái URL để nút Back trình duyệt quay về đúng địa điểm */
                    }}
                  />
                ))}

                {(postsData?.items || []).length < (postsData?.total || 0) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((prev) => prev + 1)}
                    disabled={isFetchingPosts}
                    className="w-full mt-2 text-xs font-medium cursor-pointer"
                  >
                    {isFetchingPosts ? (
                      <RefreshCw className="size-3.5 animate-spin mr-1.5" />
                    ) : null}
                    Xem thêm bài viết ({(postsData?.items || []).length}/{postsData?.total || 0})
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </MapSidePanel>
  )
}
