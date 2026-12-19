/** Tiền tố route của khu vực quản trị (D1). */
export const ADMIN_BASE = '/admin'

/** Khoá lưu phiên đăng nhập và token admin trong localStorage (mục 5.5). */
export const ADMIN_SESSION_KEY = 'nearby-admin-session'
export const ADMIN_ACCESS_TOKEN_KEY = 'nearby-admin-access-token'
export const ADMIN_REFRESH_TOKEN_KEY = 'nearby-admin-refresh-token'

/** `VITE_USE_MOCK=false` mới gọi API thật; mặc định chạy mock (mục 5.4). */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

/** Độ dài tối đa theo cột DB varchar(255) (reports.resolution_note, notifications.content, ...). */
export const TEXT_MAX_LENGTH = 255

/** Số ký tự hiển thị của nội dung bài viết trong bảng; bài viết là TEXT có thể rất dài (S10). */
export const POST_PREVIEW_CHARS = 140

export const DEFAULT_PAGE_SIZE = 10
export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const

export const OTHER_REASON_VALUE = 'Lý do khác'

/** Danh sách lý do vi phạm chuẩn dùng chung cho lọc báo cáo & kiểm duyệt chủ động. */
export const MODERATION_PRESET_REASONS = [
  'Thông tin sai sự thật, lừa đảo, gian lận',
  'Thù ghét, lạm dụng hoặc quấy rối',
  'Phát ngôn mang tính bạo lực',
  'Nội dung phản cảm hoặc bạo lực',
  'Mạo danh',
  'Tự tử hoặc tự làm hại bản thân',
  'Chủ nghĩa khủng bố hoặc chủ nghĩa cực đoan bạo lực',
  OTHER_REASON_VALUE,
] as const

/**
 * Lý do báo cáo. `reports.reason` là text tự do nên đây chỉ là bảng ánh xạ để hiển thị & lọc:
 * chuỗi không có trong bảng được hiển thị nguyên văn.
 */
export const REPORT_REASONS: Record<string, string> = {
  'Thông tin sai sự thật, lừa đảo, gian lận': 'Thông tin sai sự thật, lừa đảo, gian lận',
  'Thù ghét, lạm dụng hoặc quấy rối': 'Thù ghét, lạm dụng hoặc quấy rối',
  'Phát ngôn mang tính bạo lực': 'Phát ngôn mang tính bạo lực',
  'Nội dung phản cảm hoặc bạo lực': 'Nội dung phản cảm hoặc bạo lực',
  'Mạo danh': 'Mạo danh',
  'Tự tử hoặc tự làm hại bản thân': 'Tự tử hoặc tự làm hại bản thân',
  'Chủ nghĩa khủng bố hoặc chủ nghĩa cực đoan bạo lực':
    'Chủ nghĩa khủng bố hoặc chủ nghĩa cực đoan bạo lực',
  [OTHER_REASON_VALUE]: OTHER_REASON_VALUE,
}
