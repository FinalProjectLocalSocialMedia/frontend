import { useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  Eye,
  FileText,
  ListFilter,
  Minus,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { usePendingReportCount } from '@/features/admin-moderation/api/shell.queries'
import { PageHeader } from '@/features/admin-moderation/components/page-header'
import type { StatsRange, Uuid } from '@/features/admin-moderation/lib/types'
import { cn } from '@/lib/utils'
import { contentKeys } from '../api/content.queries'
import { usePostStats, useTrendingPosts } from '../api/stats.queries'
import { ContentPostsTable } from '../components/content-posts-table'
import { ContentStatsChart } from '../components/content-stats-chart'
import { PostDetailDrawer } from '../components/post-detail-drawer'
import { TrendingKeywordsCard } from '../components/trending-keywords-card'
import { TrendingPostsCard } from '../components/trending-posts-card'

const RANGE_LABELS: Record<StatsRange, string> = {
  '7d': '7 ngày qua',
  '30d': '30 ngày qua',
  '90d': '90 ngày qua',
}

export function ContentOverviewPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab = searchParams.get('tab') === 'analytics' ? 'analytics' : 'posts'
  const rawRange = searchParams.get('range') as StatsRange | null
  const currentRange: StatsRange = rawRange === '30d' || rawRange === '90d' ? rawRange : '7d'

  const [selectedPostId, setSelectedPostId] = useState<Uuid | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const handleOpenPostDetail = (postId: Uuid) => {
    setSelectedPostId(postId)
    setDrawerOpen(true)
  }

  const handleTabChange = (tab: string) => {
    const nextParams = new URLSearchParams(searchParams)
    if (tab === 'posts') {
      nextParams.delete('tab')
    } else {
      nextParams.set('tab', tab)
    }
    setSearchParams(nextParams)
  }

  const handleRangeChange = (val: string) => {
    if (!val) return
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('range', val)
    setSearchParams(nextParams)
  }

  const handleSelectTrendingKeyword = (keyword: string) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('tab')
    nextParams.set('q', keyword)
    nextParams.set('page', '1')
    setSearchParams(nextParams)
  }

  // Data queries cho tab Thống kê & Xu hướng
  const {
    data: postStats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
    isFetching: isStatsFetching,
  } = usePostStats(currentRange)

  const {
    data: trendingPosts,
    isLoading: isPostsLoading,
    refetch: refetchTrendingPosts,
    isFetching: isPostsFetching,
  } = useTrendingPosts(currentRange, 10)

  const { data: pendingReportCount = 0 } = usePendingReportCount()

  const isRefreshing = isStatsFetching || isPostsFetching

  const handleRefreshAll = () => {
    queryClient.invalidateQueries({ queryKey: contentKeys.all })
    refetchStats()
    refetchTrendingPosts()
  }

  const overview = postStats?.overview
  const isPositiveGrowth = overview && overview.growthPct > 0
  const isNegativeGrowth = overview && overview.growthPct < 0
  const viewsGrowthPct = overview?.viewsGrowthPct ?? 0

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title="Quản lý & Thống kê nội dung"
          description="Tìm kiếm, lọc và chủ động kiểm duyệt toàn bộ bài viết, bình luận, đồng thời theo dõi lượt xem và từ khoá thịnh hành."
        />

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeTab === 'analytics' && (
            <ToggleGroup
              value={[currentRange]}
              onValueChange={(val) => {
                if (val && val[0]) handleRangeChange(val[0])
              }}
              className="border rounded-lg p-0.5 bg-muted/40"
            >
              <ToggleGroupItem
                value="7d"
                className="text-xs px-2.5 py-1 h-7 data-[state=on]:bg-background data-[state=on]:shadow-xs"
              >
                7 ngày
              </ToggleGroupItem>
              <ToggleGroupItem
                value="30d"
                className="text-xs px-2.5 py-1 h-7 data-[state=on]:bg-background data-[state=on]:shadow-xs"
              >
                30 ngày
              </ToggleGroupItem>
              <ToggleGroupItem
                value="90d"
                className="text-xs px-2.5 py-1 h-7 data-[state=on]:bg-background data-[state=on]:shadow-xs"
              >
                90 ngày
              </ToggleGroupItem>
            </ToggleGroup>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="gap-1.5 text-xs h-8"
          >
            <RefreshCw className={cn('size-3.5', isRefreshing && 'animate-spin')} />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Thẻ tóm tắt báo cáo nội dung chờ xử lý */}
      {pendingReportCount > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <ShieldAlert className="size-5" />
            </div>
            <div>
              <p className="font-semibold text-foreground text-sm">
                Đang có {pendingReportCount} báo cáo vi phạm nội dung đang chờ kiểm duyệt
              </p>
              <p className="text-muted-foreground pt-0.5">
                Các bài viết và bình luận bị cộng đồng báo cáo cần được xem xét xử lý theo quy
                chuẩn.
              </p>
            </div>
          </div>

          <Link
            to="/admin/reports?target=content"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'gap-1 text-xs shrink-0 border-amber-500/40 hover:bg-amber-500/20',
            )}
          >
            <span>Đến trang Báo cáo</span>
            <ChevronRight className="size-3.5" />
          </Link>
        </div>
      )}

      {/* 2 Tabs chính: Quản lý bài viết vs Thống kê & Xu hướng */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-col gap-5">
        <TabsList className="h-9">
          <TabsTrigger value="posts" className="text-xs px-3 gap-1.5">
            <ListFilter className="size-3.5" />
            Quản lý bài viết
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs px-3 gap-1.5">
            <BarChart3 className="size-3.5" />
            Thống kê & Xu hướng
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Toàn bộ bài viết + tìm kiếm + lọc + kiểm duyệt chủ động */}
        <TabsContent value="posts" className="mt-0">
          <ContentPostsTable onOpenDetail={handleOpenPostDetail} />
        </TabsContent>

        {/* Tab 2: KPI + Biểu đồ bài viết/lượt xem + Từ khoá thịnh hành + Bài viết thịnh hành */}
        <TabsContent value="analytics" className="mt-0 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Tổng số bài viết */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Tổng số bài viết</CardDescription>
                <CardTitle className="text-2xl font-bold flex items-center justify-between">
                  {isStatsLoading ? (
                    <Skeleton className="h-8 w-24" />
                  ) : (
                    <span>{overview?.totalPosts.toLocaleString() ?? '—'}</span>
                  )}
                  <FileText className="size-5 text-muted-foreground/50" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground">
                {isStatsLoading ? (
                  <Skeleton className="h-4 w-32" />
                ) : (
                  <span>
                    Mới ({RANGE_LABELS[currentRange]}): +
                    {(currentRange === '7d'
                      ? overview?.newPosts.last7d
                      : currentRange === '30d'
                        ? overview?.newPosts.last30d
                        : postStats?.series.reduce((sum, s) => sum + s.count, 0)
                    )?.toLocaleString() ?? 0}{' '}
                    (hôm nay: +{overview?.newPosts.today ?? 0})
                  </span>
                )}
              </CardContent>
            </Card>

            {/* KPI 2: Lượt xem bài viết (MỚI) */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">
                  Lượt xem bài viết ({RANGE_LABELS[currentRange]})
                </CardDescription>
                <CardTitle className="text-2xl font-bold flex items-center justify-between">
                  {isStatsLoading ? (
                    <Skeleton className="h-8 w-24" />
                  ) : (
                    <span>{(overview?.viewsInRange ?? 0).toLocaleString()}</span>
                  )}
                  <Eye className="size-5 text-sky-500/70" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground flex items-center justify-between gap-2">
                {isStatsLoading ? (
                  <Skeleton className="h-4 w-36" />
                ) : (
                  <>
                    <span>
                      Tổng: {(overview?.totalViews ?? 0).toLocaleString()} · Hôm nay: +
                      {(overview?.viewsToday ?? 0).toLocaleString()}
                    </span>
                    <span
                      className={cn(
                        'font-mono font-semibold shrink-0',
                        viewsGrowthPct > 0 && 'text-emerald-600 dark:text-emerald-400',
                        viewsGrowthPct < 0 && 'text-rose-600 dark:text-rose-400',
                      )}
                    >
                      {viewsGrowthPct > 0 ? `+${viewsGrowthPct}%` : `${viewsGrowthPct}%`}
                    </span>
                  </>
                )}
              </CardContent>
            </Card>

            {/* KPI 3: Tăng trưởng bài viết so với kỳ trước */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Tăng trưởng bài viết</CardDescription>
                <CardTitle className="text-2xl font-bold flex items-center justify-between">
                  {isStatsLoading ? (
                    <Skeleton className="h-8 w-24" />
                  ) : (
                    <div
                      className={cn(
                        'flex items-center gap-1 font-mono',
                        isPositiveGrowth && 'text-emerald-600 dark:text-emerald-400',
                        isNegativeGrowth && 'text-rose-600 dark:text-rose-400',
                        !isPositiveGrowth && !isNegativeGrowth && 'text-foreground',
                      )}
                    >
                      {isPositiveGrowth ? (
                        <ArrowUpRight className="size-6 shrink-0" />
                      ) : isNegativeGrowth ? (
                        <ArrowDownRight className="size-6 shrink-0" />
                      ) : (
                        <Minus className="size-6 shrink-0" />
                      )}
                      <span>{overview?.growthPct ?? 0}%</span>
                    </div>
                  )}
                  <TrendingUp className="size-5 text-primary/50" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground">
                {isStatsLoading ? (
                  <Skeleton className="h-4 w-32" />
                ) : (
                  <span>So sánh với {RANGE_LABELS[currentRange]} liền trước</span>
                )}
              </CardContent>
            </Card>

            {/* KPI 4: Tác giả hoạt động */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Tác giả hoạt động</CardDescription>
                <CardTitle className="text-2xl font-bold flex items-center justify-between">
                  {isStatsLoading ? (
                    <Skeleton className="h-8 w-24" />
                  ) : (
                    <span>{overview?.activeAuthors.toLocaleString() ?? '—'}</span>
                  )}
                  <Users className="size-5 text-muted-foreground/50" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground">
                {isStatsLoading ? (
                  <Skeleton className="h-4 w-32" />
                ) : (
                  <span>Người dùng đã đăng bài trong {RANGE_LABELS[currentRange]}</span>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Grid: Biểu đồ bài viết/lượt xem & Những từ khoá thịnh hành (trending-service) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ContentStatsChart
                series={postStats?.series}
                isLoading={isStatsLoading}
                rangeLabel={RANGE_LABELS[currentRange]}
              />
            </div>

            <div className="lg:col-span-1">
              <TrendingKeywordsCard onSelectKeyword={handleSelectTrendingKeyword} limit={10} />
            </div>
          </div>

          {/* Top bài viết thịnh hành (nhấn vào mở PostDetailDrawer có bình luận & kiểm duyệt) */}
          <TrendingPostsCard
            posts={trendingPosts}
            isLoading={isPostsLoading}
            onSelectPost={handleOpenPostDetail}
          />
        </TabsContent>
      </Tabs>

      {/* Drawer chi tiết bài viết + bình luận + lịch sử kiểm duyệt */}
      <PostDetailDrawer
        postId={selectedPostId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  )
}
