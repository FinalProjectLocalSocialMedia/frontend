import { useState } from 'react'
import {
  Eye,
  EyeOff,
  Flag,
  Heart,
  MessageSquare,
  MoreHorizontal,
  RotateCcw,
  Search,
  Trash2,
  User,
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
import { Skeleton } from '@/components/ui/skeleton'
import { usePermission } from '@/features/admin-moderation/auth/auth-context'
import { ReasonDialog } from '@/features/admin-moderation/components/reason-dialog'
import { StatusBadge } from '@/features/admin-moderation/components/status-badge'
import { MODERATION_PRESET_REASONS } from '@/features/admin-moderation/lib/constants'
import { formatDateTime } from '@/features/admin-moderation/lib/formatters'
import { initialsOf } from '@/features/admin-moderation/lib/labels'
import type { AdminCommentItem, PostStatus, Uuid } from '@/features/admin-moderation/lib/types'
import { type ContentModerationVerb } from '../api/content.http'
import { useAdminPostComments, useModerateComment } from '../api/content.queries'
import { CONTENT_ACTION_DIALOG_META } from './content-action-meta'

interface PostCommentsPanelProps {
  postId: Uuid
}

export function PostCommentsPanel({ postId }: PostCommentsPanelProps) {
  const canViewUsers = usePermission('users.read')

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<PostStatus | 'ALL'>('ALL')
  const [pendingOnly, setPendingOnly] = useState<'ALL' | 'true' | 'false'>('ALL')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<Uuid | null>(null)

  const [pendingAction, setPendingAction] = useState<{
    comment: AdminCommentItem
    verb: ContentModerationVerb
  } | null>(null)

  const { data, isLoading } = useAdminPostComments(postId, {
    page,
    pageSize: 10,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    hasPendingReports: pendingOnly === 'ALL' ? undefined : pendingOnly === 'true',
    q: searchQuery || undefined,
  })

  const moderateMutation = useModerateComment(postId)

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / 10))

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    setSearchQuery(searchInput.trim())
  }

  const dialogMeta = pendingAction
    ? CONTENT_ACTION_DIALOG_META.COMMENT[pendingAction.verb]
    : null

  return (
    <div className="space-y-3">
      {/* Bộ lọc bình luận */}
      <div className="flex flex-col gap-2">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm nội dung bình luận..."
              className="pl-8 h-8 text-xs"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" className="h-8 text-xs">
            Tìm
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter((val ?? 'ALL') as PostStatus | 'ALL')
              setPage(1)
            }}
            items={{
              ALL: 'Mọi trạng thái',
              ACTIVE: 'Đang hiển thị',
              HIDDEN: 'Đang ẩn',
              REMOVED: 'Đã gỡ',
            }}
          >
            <SelectTrigger className="w-[140px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">Mọi trạng thái</SelectItem>
              <SelectItem value="ACTIVE" className="text-xs">Đang hiển thị</SelectItem>
              <SelectItem value="HIDDEN" className="text-xs">Đang ẩn</SelectItem>
              <SelectItem value="REMOVED" className="text-xs">Đã gỡ</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={pendingOnly}
            onValueChange={(val) => {
              setPendingOnly((val ?? 'ALL') as 'ALL' | 'true' | 'false')
              setPage(1)
            }}
            items={{
              ALL: 'Mọi báo cáo',
              true: 'Có báo cáo chờ',
              false: 'Không có báo cáo chờ',
            }}
          >
            <SelectTrigger className="w-[165px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">Mọi báo cáo</SelectItem>
              <SelectItem value="true" className="text-xs">Có báo cáo chờ</SelectItem>
              <SelectItem value="false" className="text-xs">Không có báo cáo chờ</SelectItem>
            </SelectContent>
          </Select>

          <span className="ml-auto text-[11px] text-muted-foreground">
            Tổng: <strong className="text-foreground">{total}</strong> bình luận
          </span>
        </div>
      </div>

      {/* Danh sách bình luận */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
          Không có bình luận nào phù hợp với bộ lọc
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((comment) => {
            const isExpanded = expandedId === comment.id
            const reportsUrl = `/admin/reports?target=content&targetType=COMMENT&targetId=${comment.id}&status=ALL`

            return (
              <div
                key={comment.id}
                className="rounded-lg border bg-card p-3 space-y-2 text-xs transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar className="size-7 shrink-0 border">
                      {comment.author?.avatarUrl && (
                        <AvatarImage src={comment.author.avatarUrl} alt={comment.author.displayName} />
                      )}
                      <AvatarFallback className="text-[10px]">
                        {initialsOf(comment.author?.displayName ?? 'U')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {canViewUsers && comment.author?.id ? (
                          <Link
                            to={`/admin/users/${comment.author.id}`}
                            className="font-semibold text-foreground hover:underline truncate"
                          >
                            {comment.author.displayName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-foreground truncate">
                            {comment.author?.displayName ?? 'Người dùng'}
                          </span>
                        )}
                        <StatusBadge type="post-status" value={comment.status} className="text-[10px] py-0" />
                        {comment.parentCommentId && (
                          <Badge variant="outline" className="text-[10px] py-0">
                            Phản hồi
                          </Badge>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {formatDateTime(comment.createdAt)}
                        {comment.author?.email ? ` · ${comment.author.email}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Menu thao tác bình luận */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={<Button variant="ghost" size="icon-xs" className="shrink-0" />}
                    >
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 text-xs">
                      <DropdownMenuItem
                        onClick={() => setExpandedId(isExpanded ? null : comment.id)}
                        className="gap-2 text-xs"
                      >
                        <Eye className="size-3.5" />
                        {isExpanded ? 'Thu gọn chi tiết' : 'Xem chi tiết'}
                      </DropdownMenuItem>

                      {canViewUsers && comment.author?.id && (
                        <DropdownMenuItem
                          render={<Link to={`/admin/users/${comment.author.id}`} />}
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
                        {comment.reports.totalCount > 0 && (
                          <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0">
                            {comment.reports.totalCount}
                          </Badge>
                        )}
                      </DropdownMenuItem>

                      {comment.status !== 'REMOVED' && <DropdownMenuSeparator />}

                      {comment.status === 'ACTIVE' && (
                        <DropdownMenuItem
                          onClick={() => setPendingAction({ comment, verb: 'hide' })}
                          className="gap-2 text-xs text-amber-700 dark:text-amber-400"
                        >
                          <EyeOff className="size-3.5" />
                          Ẩn bình luận
                        </DropdownMenuItem>
                      )}

                      {comment.status === 'HIDDEN' && (
                        <DropdownMenuItem
                          onClick={() => setPendingAction({ comment, verb: 'restore' })}
                          className="gap-2 text-xs text-emerald-700 dark:text-emerald-400"
                        >
                          <RotateCcw className="size-3.5" />
                          Khôi phục bình luận
                        </DropdownMenuItem>
                      )}

                      {comment.status !== 'REMOVED' && (
                        <DropdownMenuItem
                          onClick={() => setPendingAction({ comment, verb: 'remove' })}
                          className="gap-2 text-xs text-destructive focus:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                          Gỡ bình luận
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Nội dung bình luận */}
                <p
                  className={
                    isExpanded
                      ? 'text-foreground whitespace-pre-wrap leading-relaxed'
                      : 'text-foreground line-clamp-3 leading-relaxed'
                  }
                >
                  {comment.content}
                </p>

                {/* Chi tiết mở rộng (ID, media) */}
                {isExpanded && (
                  <div className="space-y-2 pt-1 border-t">
                    <p className="text-[10px] font-mono text-muted-foreground">
                      ID bình luận: {comment.id}
                      {comment.parentCommentId ? ` · Cha: ${comment.parentCommentId}` : ''}
                    </p>
                    {comment.media && comment.media.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {comment.media.map((m, idx) => (
                          <a
                            key={idx}
                            href={m.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block rounded-md overflow-hidden border bg-muted aspect-square"
                          >
                            <img
                              src={m.thumbnailUrl || m.url}
                              alt="Media bình luận"
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer chỉ số */}
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="size-3 text-rose-500/70" />
                    {comment.likesCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="size-3 text-blue-500/70" />
                    {comment.repliesCount} phản hồi
                  </span>
                  {comment.reports.pendingCount > 0 && (
                    <Link
                      to={reportsUrl}
                      className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium hover:underline ml-auto"
                    >
                      <Flag className="size-3" />
                      {comment.reports.pendingCount} báo cáo chờ
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs">
          <span className="text-muted-foreground">
            Trang {page}/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="xs"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Sau
            </Button>
          </div>
        </div>
      )}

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
              commentId: pendingAction.comment.id,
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
