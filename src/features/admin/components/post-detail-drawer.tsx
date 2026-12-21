import { useState } from 'react'
import {
  Bookmark,
  Calendar,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Heart,
  History,
  MapPin,
  MessageSquare,
  RotateCcw,
  Share2,
  Trash2,
  User,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/features/admin-moderation/auth/auth-context'
import { CopyId } from '@/features/admin-moderation/components/copy-id'
import { ReasonDialog } from '@/features/admin-moderation/components/reason-dialog'
import { StatusBadge } from '@/features/admin-moderation/components/status-badge'
import { MODERATION_PRESET_REASONS } from '@/features/admin-moderation/lib/constants'
import { formatDateTime } from '@/features/admin-moderation/lib/formatters'
import { auditActionLabel, initialsOf } from '@/features/admin-moderation/lib/labels'
import type { Uuid } from '@/features/admin-moderation/lib/types'
import { cn } from '@/lib/utils'
import { type ContentModerationVerb } from '../api/content.http'
import {
  useAdminPostAuditLogs,
  useAdminPostDetail,
  useModeratePost,
} from '../api/content.queries'
import { CONTENT_ACTION_DIALOG_META } from './content-action-meta'
import { PostCommentsPanel } from './post-comments-panel'

interface PostDetailDrawerProps {
  postId: Uuid | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PostDetailDrawer({ postId, open, onOpenChange }: PostDetailDrawerProps) {
  const canViewUsers = usePermission('users.read')
  const canReadAudit = usePermission('audit.read')

  const [activeTab, setActiveTab] = useState<'detail' | 'comments' | 'audit'>('detail')
  const [actionVerb, setActionVerb] = useState<ContentModerationVerb | null>(null)

  const { data: post, isLoading } = useAdminPostDetail(postId, open)
  const { data: auditLogs = [], isLoading: isAuditLoading } = useAdminPostAuditLogs(
    postId,
    open && activeTab === 'audit' && canReadAudit,
  )
  const moderateMutation = useModeratePost()

  if (!postId) return null

  const reportsUrl = `/admin/reports?target=content&targetType=POST&targetId=${postId}&status=ALL`
  const dialogMeta = actionVerb ? CONTENT_ACTION_DIALOG_META.POST[actionVerb] : null

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="text-left space-y-2 px-6 pt-5 pb-4 border-b shrink-0">
            <div className="flex items-center justify-between gap-2 flex-wrap pr-8">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-bold text-foreground">
                  Chi tiết bài viết
                </DialogTitle>
                {post && <StatusBadge type="post-status" value={post.status} />}
                {post && post.reports.pendingCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[11px] gap-1"
                  >
                    <Flag className="size-3" />
                    {post.reports.pendingCount} báo cáo chờ
                  </Badge>
                )}
              </div>
            </div>

            <DialogDescription className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Mã bài viết:</span>
              <CopyId id={postId} />
            </DialogDescription>

            {/* Thanh thao tác nhanh trên bài viết */}
            {post && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {post.status === 'ACTIVE' && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setActionVerb('hide')}
                    className="gap-1.5 text-amber-700 dark:text-amber-400 border-amber-500/40 hover:bg-amber-500/10"
                  >
                    <EyeOff className="size-3.5" />
                    Ẩn bài viết
                  </Button>
                )}

                {post.status === 'HIDDEN' && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setActionVerb('restore')}
                    className="gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/10"
                  >
                    <RotateCcw className="size-3.5" />
                    Khôi phục
                  </Button>
                )}

                {post.status !== 'REMOVED' && (
                  <Button
                    size="xs"
                    variant="destructive"
                    onClick={() => setActionVerb('remove')}
                    className="gap-1.5"
                  >
                    <Trash2 className="size-3.5" />
                    Gỡ bài viết
                  </Button>
                )}

                <Link
                  to={reportsUrl}
                  className={cn(buttonVariants({ variant: 'outline', size: 'xs' }), 'gap-1.5')}
                >
                  <Flag className="size-3.5" />
                  Báo cáo liên quan ({post.reports.totalCount})
                </Link>

                {canViewUsers && post.author?.id && (
                  <Link
                    to={`/admin/users/${post.author.id}`}
                    className={cn(buttonVariants({ variant: 'outline', size: 'xs' }), 'gap-1.5')}
                  >
                    <User className="size-3.5" />
                    Tác giả
                  </Link>
                )}
              </div>
            )}
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">

          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : !post ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Không tìm thấy thông tin bài viết
            </div>
          ) : (
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as 'detail' | 'comments' | 'audit')}
              className="flex-col gap-4"
            >
              <TabsList className="h-9 w-full justify-start">
                <TabsTrigger value="detail" className="text-xs gap-1.5">
                  <FileText className="size-3.5" />
                  Chi tiết
                </TabsTrigger>
                <TabsTrigger value="comments" className="text-xs gap-1.5">
                  <MessageSquare className="size-3.5" />
                  Bình luận ({post.counts.comments})
                </TabsTrigger>
                {canReadAudit && (
                  <TabsTrigger value="audit" className="text-xs gap-1.5">
                    <History className="size-3.5" />
                    Lịch sử kiểm duyệt
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Tab 1: Nội dung & Thống kê tương tác */}
              <TabsContent value="detail" className="space-y-5 mt-0">
                {/* Tác giả */}
                <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                  <Avatar className="size-10 border">
                    {post.author?.avatarUrl && (
                      <AvatarImage src={post.author.avatarUrl} alt={post.author.displayName} />
                    )}
                    <AvatarFallback>{initialsOf(post.author?.displayName ?? 'U')}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {canViewUsers && post.author?.id ? (
                        <Link
                          to={`/admin/users/${post.author.id}`}
                          className="text-xs font-semibold text-foreground hover:underline truncate"
                        >
                          {post.author.displayName}
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold text-foreground truncate">
                          {post.author?.displayName ?? 'Người dùng'}
                        </span>
                      )}
                      {post.author?.status && (
                        <StatusBadge
                          type="user-status"
                          value={post.author.status}
                          className="text-[10px] py-0"
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground pt-0.5">
                      {post.author?.email && <span>{post.author.email}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3 shrink-0" />
                        {formatDateTime(post.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Địa điểm */}
                {post.locationName && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/20 px-3 py-2 rounded-lg border">
                    <MapPin className="size-3.5 text-primary shrink-0" />
                    <span className="font-medium text-foreground truncate">
                      {post.locationName}
                    </span>
                  </div>
                )}

                {/* Toàn văn nội dung */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Nội dung bài viết
                  </h4>
                  <div className="rounded-xl border bg-card p-4 text-xs leading-relaxed text-foreground whitespace-pre-wrap select-text">
                    {post.content}
                  </div>
                </div>

                {/* Media đính kèm */}
                {post.media && post.media.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Phương tiện đính kèm ({post.media.length})
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {post.media.map((m, idx) => (
                        <a
                          key={idx}
                          href={m.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg overflow-hidden border bg-muted aspect-square"
                        >
                          <img
                            src={m.thumbnailUrl || m.url}
                            alt={`Media ${idx + 1}`}
                            className="w-full h-full object-cover hover:scale-105 transition-transform"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bài viết gốc nếu là bài chia sẻ */}
                {post.sharedPost && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Bài viết được chia sẻ
                    </h4>
                    <div className="rounded-xl border bg-muted/20 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {post.sharedPost.author?.displayName ?? 'Người dùng'}
                        </span>
                        <StatusBadge
                          type="post-status"
                          value={post.sharedPost.status}
                          className="text-[10px] py-0"
                        />
                      </div>
                      <p className="text-muted-foreground whitespace-pre-wrap line-clamp-4">
                        {post.sharedPost.content}
                      </p>
                    </div>
                  </div>
                )}

                {/* Chỉ số tương tác */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Thống kê tương tác
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <MetricTile icon={Eye} label="Lượt xem" value={post.counts.views} />
                    <MetricTile
                      icon={Heart}
                      label="Lượt thích"
                      value={post.counts.likes}
                      iconClass="text-rose-500"
                    />
                    <MetricTile
                      icon={MessageSquare}
                      label="Bình luận"
                      value={post.counts.comments}
                      iconClass="text-blue-500"
                    />
                    <MetricTile
                      icon={Share2}
                      label="Chia sẻ"
                      value={post.counts.shares}
                      iconClass="text-emerald-500"
                    />
                    <MetricTile
                      icon={Bookmark}
                      label="Lưu bài"
                      value={post.counts.saves}
                      iconClass="text-amber-500"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* Tab 2: Bình luận */}
              <TabsContent value="comments" className="mt-0">
                <PostCommentsPanel postId={post.id} />
              </TabsContent>

              {/* Tab 3: Lịch sử kiểm duyệt (Audit Log) */}
              {canReadAudit && (
                <TabsContent value="audit" className="mt-0 space-y-2.5">
                  {isAuditLoading ? (
                    <div className="space-y-2">
                      {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full rounded-lg" />
                      ))}
                    </div>
                  ) : auditLogs.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
                      Chưa có thao tác kiểm duyệt nào được ghi nhận cho bài viết này
                    </div>
                  ) : (
                    auditLogs.map((item) => {
                      const reason =
                        typeof item.details?.reason === 'string' ? item.details.reason : null
                      return (
                        <div
                          key={item.id}
                          className="rounded-lg border bg-card p-3 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="secondary" className="text-[11px] font-semibold">
                              {auditActionLabel(item.action)}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {formatDateTime(item.occurredAt)}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            Thực hiện bởi:{' '}
                            <span className="font-medium text-foreground">
                              {item.actor?.email || 'Nhân viên'}
                            </span>{' '}
                            ({item.actor?.role})
                          </p>
                          {reason && (
                            <p className="rounded bg-muted/40 px-2.5 py-1.5 text-foreground">
                              <span className="text-muted-foreground">Lý do: </span>
                              {reason}
                            </p>
                          )}
                        </div>
                      )
                    })
                  )}
                </TabsContent>
              )}
            </Tabs>
          )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Hộp thoại nhập lý do bắt buộc */}
      {dialogMeta && actionVerb && (
        <ReasonDialog
          open={Boolean(actionVerb)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setActionVerb(null)
          }}
          title={dialogMeta.title}
          description={dialogMeta.description}
          label="Lý do thực hiện (bắt buộc)"
          placeholder={dialogMeta.placeholder}
          confirmText={dialogMeta.confirmText}
          variant={dialogMeta.variant}
          requireReason
          maxLength={500}
          presetReasons={actionVerb === 'restore' ? undefined : MODERATION_PRESET_REASONS}
          helperNote="Lý do sẽ được gửi thông báo tới tác giả và lưu vào nhật ký kiểm toán (Audit Log)."
          onSubmit={async (reason) => {
            await moderateMutation.mutateAsync({
              postId,
              action: actionVerb,
              reason,
            })
            setActionVerb(null)
          }}
        />
      )}
    </>
  )
}

function MetricTile({
  icon: Icon,
  label,
  value,
  iconClass,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  iconClass?: string
}) {
  return (
    <div className="p-2.5 rounded-lg border bg-card space-y-1">
      <div className="flex items-center gap-1 text-muted-foreground text-[11px]">
        <Icon className={cn('size-3.5', iconClass)} />
        <span className="truncate">{label}</span>
      </div>
      <p className="text-sm font-bold font-mono text-foreground">{value.toLocaleString()}</p>
    </div>
  )
}
