import { useEffect, useMemo, useState } from 'react'
import {
  Eye,
  EyeOff,
  Flag,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { usePermission } from '@/features/admin-moderation/auth/auth-context'
import { DataTable, type DataTableColumn } from '@/features/admin-moderation/components/data-table'
import { ReasonDialog } from '@/features/admin-moderation/components/reason-dialog'
import { StatusBadge } from '@/features/admin-moderation/components/status-badge'
import {
  MODERATION_PRESET_REASONS,
  POST_PREVIEW_CHARS,
} from '@/features/admin-moderation/lib/constants'
import { formatDateTime, truncateText } from '@/features/admin-moderation/lib/formatters'
import { initialsOf } from '@/features/admin-moderation/lib/labels'
import type { AdminPostListItem, PostStatus, Uuid } from '@/features/admin-moderation/lib/types'
import { useUrlTableState } from '@/features/admin-moderation/lib/use-url-table-state'
import { type ContentModerationVerb } from '../api/content.http'
import { useAdminPosts, useModeratePost } from '../api/content.queries'
import { CONTENT_ACTION_DIALOG_META } from './content-action-meta'

interface ContentPostsTableProps {
  onOpenDetail: (postId: Uuid) => void
}

const SORT_LABELS: Record<string, string> = {
  'createdAt:desc': 'Mới nhất',
  'createdAt:asc': 'Cũ nhất',
  'views:desc': 'Lượt xem cao nhất',
  'likes:desc': 'Nhiều lượt thích nhất',
  'comments:desc': 'Nhiều bình luận nhất',
  'pendingReports:desc': 'Nhiều báo cáo chờ nhất',
}

export function ContentPostsTable({ onOpenDetail }: ContentPostsTableProps) {
  const canViewUsers = usePermission('users.read')

  const { page, pageSize, getParam, setPage, setPageSize, setParam } = useUrlTableState({
    sort: { field: 'createdAt', direction: 'desc' },
  })

  const searchQuery = getParam('q') || ''
  const selectedStatus = (getParam('status') as PostStatus | 'ALL') || 'ALL'
  const selectedPending = (getParam('pending') as 'ALL' | 'true' | 'false') || 'ALL'
  const fromDate = getParam('from') || ''
  const toDate = getParam('to') || ''
  const selectedSort = getParam('sort') || 'createdAt:desc'

  const [searchInput, setSearchInput] = useState(searchQuery)
  const [pendingAction, setPendingAction] = useState<{
    post: AdminPostListItem
    verb: ContentModerationVerb
  } | null>(null)

  useEffect(() => {
    setSearchInput(searchQuery)
  }, [searchQuery])

  const queryParams = useMemo(() => {
    return {
      q: searchQuery.trim() || undefined,
      status: selectedStatus === 'ALL' ? undefined : selectedStatus,
      hasPendingReports: selectedPending === 'ALL' ? undefined : selectedPending === 'true',
      from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined,
      to: toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined,
      sort: selectedSort,
      page,
      pageSize,
    }
  }, [searchQuery, selectedStatus, selectedPending, fromDate, toDate, selectedSort, page, pageSize])

  const { data, isLoading, error, refetch } = useAdminPosts(queryParams)
  const moderateMutation = useModeratePost()

  const hasActiveFilters = Boolean(
    searchQuery ||
      selectedStatus !== 'ALL' ||
      selectedPending !== 'ALL' ||
      fromDate ||
      toDate ||
      selectedSort !== 'createdAt:desc',
  )

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setParam('q', searchInput.trim() || undefined)
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setParam('q', undefined)
    setParam('status', undefined)
    setParam('pending', undefined)
    setParam('from', undefined)
    setParam('to', undefined)
    setParam('sort', undefined)
  }

  const columns: DataTableColumn<AdminPostListItem>[] = [
    {
      id: 'content',
      header: 'Bài viết',
      className: 'min-w-[260px]',
      cell: (post) => (
        <div
          onClick={() => onOpenDetail(post.id)}
          className="space-y-1 cursor-pointer group"
        >
          <p className="line-clamp-2 text-foreground leading-relaxed group-hover:text-primary transition-colors">
            {truncateText(post.content, POST_PREVIEW_CHARS)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
            <span className="font-mono">#{post.id.slice(0, 8)}</span>
            {post.locationName && (
              <span className="inline-flex items-center gap-0.5 truncate max-w-[180px]">
                <MapPin className="size-2.5 text-primary shrink-0" />
                <span className="truncate">{post.locationName}</span>
              </span>
            )}
            {post.hasMedia && (
              <span className="inline-flex items-center gap-0.5">
                <ImageIcon className="size-2.5 shrink-0" />
                {post.mediaCount} media
              </span>
            )}
            {post.sharedPost && (
              <Badge variant="outline" className="text-[10px] py-0 px-1">
                Chia sẻ
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'author',
      header: 'Tác giả',
      className: 'w-[190px]',
      cell: (post) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Avatar className="size-7 shrink-0 border">
            {post.author?.avatarUrl && (
              <AvatarImage src={post.author.avatarUrl} alt={post.author.displayName} />
            )}
            <AvatarFallback className="text-[10px]">
              {initialsOf(post.author?.displayName ?? 'U')}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            {canViewUsers && post.author?.id ? (
              <Link
                to={`/admin/users/${post.author.id}`}
                className="font-medium text-foreground hover:underline block truncate"
              >
                {post.author.displayName}
              </Link>
            ) : (
              <p className="font-medium text-foreground truncate">
                {post.author?.displayName ?? 'Người dùng'}
              </p>
            )}
            {post.author?.email && (
              <p className="text-[10px] text-muted-foreground truncate">{post.author.email}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      className: 'w-[120px]',
      cell: (post) => <StatusBadge type="post-status" value={post.status} />,
    },
    {
      id: 'counts',
      header: 'Tương tác',
      className: 'w-[165px]',
      cell: (post) => (
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground font-mono">
          <span className="flex items-center gap-1 text-foreground font-medium" title="Lượt xem">
            <Eye className="size-3 text-sky-500" />
            {post.counts.views.toLocaleString()}
          </span>
          <span className="flex items-center gap-1" title="Lượt thích">
            <Heart className="size-3 text-rose-500/80" />
            {post.counts.likes.toLocaleString()}
          </span>
          <span className="flex items-center gap-1" title="Bình luận">
            <MessageSquare className="size-3 text-blue-500/80" />
            {post.counts.comments.toLocaleString()}
          </span>
          <span className="flex items-center gap-1" title="Chia sẻ">
            <Share2 className="size-3 text-emerald-500/80" />
            {post.counts.shares.toLocaleString()}
          </span>
        </div>
      ),
    },
    {
      id: 'reports',
      header: 'Báo cáo',
      className: 'w-[115px]',
      cell: (post) => {
        const reportsUrl = `/admin/reports?target=content&targetType=POST&targetId=${post.id}&status=ALL`
        if (post.reports.totalCount === 0) {
          return <span className="text-[11px] text-muted-foreground">—</span>
        }
        return (
          <Link
            to={reportsUrl}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1"
          >
            {post.reports.pendingCount > 0 ? (
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[11px] gap-1 hover:bg-amber-500/20"
              >
                <Flag className="size-3" />
                {post.reports.pendingCount} chờ
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[11px] gap-1">
                <Flag className="size-3" />
                {post.reports.totalCount}
              </Badge>
            )}
          </Link>
        )
      },
    },
    {
      id: 'createdAt',
      header: 'Ngày đăng',
      className: 'w-[135px]',
      cell: (post) => (
        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
          {formatDateTime(post.createdAt)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Thao tác',
      className: 'w-[68px] text-center',
      cell: (post) => {
        const reportsUrl = `/admin/reports?target=content&targetType=POST&targetId=${post.id}&status=ALL`
        return (
          <div onClick={(e) => e.stopPropagation()} className="flex justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" />}>
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 text-xs">
                <DropdownMenuItem
                  onClick={() => onOpenDetail(post.id)}
                  className="gap-2 text-xs"
                >
                  <Eye className="size-3.5" />
                  Xem chi tiết & bình luận
                </DropdownMenuItem>

                {canViewUsers && post.author?.id && (
                  <DropdownMenuItem
                    render={<Link to={`/admin/users/${post.author.id}`} />}
                    className="gap-2 text-xs"
                  >
                    <User className="size-3.5" />
                    Xem chi tiết tác giả
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  render={<Link to={reportsUrl} />}
                  className="gap-2 text-xs"
                >
                  <Flag className="size-3.5" />
                  Xem báo cáo liên quan
                  {post.reports.totalCount > 0 && (
                    <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0">
                      {post.reports.totalCount}
                    </Badge>
                  )}
                </DropdownMenuItem>

                {post.status !== 'REMOVED' && <DropdownMenuSeparator />}

                {post.status === 'ACTIVE' && (
                  <DropdownMenuItem
                    onClick={() => setPendingAction({ post, verb: 'hide' })}
                    className="gap-2 text-xs text-amber-700 dark:text-amber-400"
                  >
                    <EyeOff className="size-3.5" />
                    Ẩn bài viết
                  </DropdownMenuItem>
                )}

                {post.status === 'HIDDEN' && (
                  <DropdownMenuItem
                    onClick={() => setPendingAction({ post, verb: 'restore' })}
                    className="gap-2 text-xs text-emerald-700 dark:text-emerald-400"
                  >
                    <RotateCcw className="size-3.5" />
                    Khôi phục bài viết
                  </DropdownMenuItem>
                )}

                {post.status !== 'REMOVED' && (
                  <DropdownMenuItem
                    onClick={() => setPendingAction({ post, verb: 'remove' })}
                    className="gap-2 text-xs text-destructive focus:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                    Gỡ bài viết
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]

  const dialogMeta = pendingAction ? CONTENT_ACTION_DIALOG_META.POST[pendingAction.verb] : null

  return (
    <div className="space-y-4">
      {/* Thanh tìm kiếm & bộ lọc */}
      <div className="rounded-lg border bg-card p-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo nội dung bài viết, tên người dùng hoặc email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-8 h-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" variant="secondary" className="h-9 text-xs">
              Tìm kiếm
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {/* Lọc trạng thái */}
            <Select
              value={selectedStatus}
              onValueChange={(val) => setParam('status', !val || val === 'ALL' ? undefined : val)}
              items={{
                ALL: 'Tất cả trạng thái',
                ACTIVE: 'Đang hiển thị',
                HIDDEN: 'Đang ẩn',
                REMOVED: 'Đã gỡ',
              }}
            >
              <SelectTrigger className="w-[150px] h-9 text-xs">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">Tất cả trạng thái</SelectItem>
                <SelectItem value="ACTIVE" className="text-xs">Đang hiển thị</SelectItem>
                <SelectItem value="HIDDEN" className="text-xs">Đang ẩn</SelectItem>
                <SelectItem value="REMOVED" className="text-xs">Đã gỡ</SelectItem>
              </SelectContent>
            </Select>

            {/* Lọc báo cáo chờ xử lý */}
            <Select
              value={selectedPending}
              onValueChange={(val) => setParam('pending', !val || val === 'ALL' ? undefined : val)}
              items={{
                ALL: 'Tất cả báo cáo',
                true: 'Có báo cáo chờ',
                false: 'Không có báo cáo chờ',
              }}
            >
              <SelectTrigger className="w-[170px] h-9 text-xs">
                <SelectValue placeholder="Báo cáo chờ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">Tất cả báo cáo</SelectItem>
                <SelectItem value="true" className="text-xs">Có báo cáo chờ</SelectItem>
                <SelectItem value="false" className="text-xs">Không có báo cáo chờ</SelectItem>
              </SelectContent>
            </Select>

            {/* Sắp xếp */}
            <Select
              value={selectedSort}
              onValueChange={(val) =>
                setParam('sort', !val || val === 'createdAt:desc' ? undefined : val)
              }
              items={SORT_LABELS}
            >
              <SelectTrigger className="w-[175px] h-9 text-xs">
                <SelectValue placeholder="Sắp xếp" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SORT_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key} className="text-xs">
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Bộ lọc khoảng thời gian & nút xóa bộ lọc */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t text-xs">
          <span className="text-muted-foreground">Thời gian đăng:</span>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setParam('from', e.target.value || undefined)}
            className="w-[145px] h-8 text-xs"
            aria-label="Từ ngày"
          />
          <span className="text-muted-foreground">đến</span>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setParam('to', e.target.value || undefined)}
            className="w-[145px] h-8 text-xs"
            aria-label="Đến ngày"
          />

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleResetFilters}
              className="gap-1 text-xs text-muted-foreground hover:text-foreground ml-auto"
            >
              <X className="size-3.5" />
              Đặt lại bộ lọc
            </Button>
          )}
        </div>
      </div>

      {/* Bảng dữ liệu bài viết */}
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        rowKey={(item) => item.id}
        loading={isLoading}
        error={error}
        onRetry={() => refetch()}
        emptyTitle="Không tìm thấy bài viết nào"
        emptyDescription="Thử thay đổi từ khoá tìm kiếm hoặc nới lỏng các bộ lọc hiện tại."
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? pageSize}
        total={data?.total ?? 0}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      {/* Hộp thoại lý do bắt buộc */}
      {dialogMeta && pendingAction && (
        <ReasonDialog
          open={Boolean(pendingAction)}
          onOpenChange={(open) => {
            if (!open) setPendingAction(null)
          }}
          title={dialogMeta.title}
          description={dialogMeta.description}
          label="Lý do thực hiện (bắt buộc)"
          placeholder={dialogMeta.placeholder}
          confirmText={dialogMeta.confirmText}
          variant={dialogMeta.variant}
          requireReason
          maxLength={500}
          presetReasons={pendingAction.verb === 'restore' ? undefined : MODERATION_PRESET_REASONS}
          helperNote="Lý do sẽ được gửi thông báo tới tác giả và lưu vào nhật ký kiểm toán (Audit Log)."
          onSubmit={async (reason) => {
            await moderateMutation.mutateAsync({
              postId: pendingAction.post.id,
              action: pendingAction.verb,
              reason,
            })
            setPendingAction(null)
          }}
        />
      )}
    </div>
  )
}
