import type { ContentModerationVerb } from '../api/content.http'

export interface ContentActionDialogMeta {
  title: string
  description: string
  placeholder: string
  confirmText: string
  variant: 'default' | 'destructive'
}

export const CONTENT_ACTION_DIALOG_META: Record<
  'POST' | 'COMMENT',
  Record<ContentModerationVerb, ContentActionDialogMeta>
> = {
  POST: {
    hide: {
      title: 'Ẩn bài viết',
      description:
        'Bài viết sẽ chuyển sang trạng thái Đang ẩn (HIDDEN), không hiển thị với người dùng khác và có thể khôi phục sau. Hành động sẽ được ghi vào Audit Log.',
      placeholder: 'Nhập lý do ẩn bài viết (bắt buộc)...',
      confirmText: 'Xác nhận ẩn',
      variant: 'default',
    },
    restore: {
      title: 'Khôi phục bài viết',
      description:
        'Bài viết sẽ chuyển từ trạng thái Đang ẩn (HIDDEN) về Đang hiển thị (ACTIVE). Hành động sẽ được ghi vào Audit Log.',
      placeholder: 'Nhập lý do khôi phục bài viết (bắt buộc)...',
      confirmText: 'Xác nhận khôi phục',
      variant: 'default',
    },
    remove: {
      title: 'Gỡ bài viết vĩnh viễn',
      description:
        'Bài viết sẽ chuyển sang trạng thái Đã gỡ (REMOVED), thông báo sẽ được gửi đến tác giả và không thể khôi phục. Hành động sẽ được ghi vào Audit Log.',
      placeholder: 'Nhập lý do gỡ bài viết (bắt buộc)...',
      confirmText: 'Xác nhận gỡ',
      variant: 'destructive',
    },
  },
  COMMENT: {
    hide: {
      title: 'Ẩn bình luận',
      description:
        'Bình luận sẽ chuyển sang trạng thái Đang ẩn (HIDDEN) và có thể khôi phục sau. Hành động sẽ được ghi vào Audit Log.',
      placeholder: 'Nhập lý do ẩn bình luận (bắt buộc)...',
      confirmText: 'Xác nhận ẩn',
      variant: 'default',
    },
    restore: {
      title: 'Khôi phục bình luận',
      description:
        'Bình luận sẽ chuyển từ trạng thái Đang ẩn (HIDDEN) về Đang hiển thị (ACTIVE). Hành động sẽ được ghi vào Audit Log.',
      placeholder: 'Nhập lý do khôi phục bình luận (bắt buộc)...',
      confirmText: 'Xác nhận khôi phục',
      variant: 'default',
    },
    remove: {
      title: 'Gỡ bình luận vĩnh viễn',
      description:
        'Bình luận sẽ chuyển sang trạng thái Đã gỡ (REMOVED) và không thể khôi phục. Hành động sẽ được ghi vào Audit Log.',
      placeholder: 'Nhập lý do gỡ bình luận (bắt buộc)...',
      confirmText: 'Xác nhận gỡ',
      variant: 'destructive',
    },
  },
}
