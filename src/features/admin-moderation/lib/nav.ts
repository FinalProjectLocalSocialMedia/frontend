import {
  Flame,
  LayoutDashboard,
  MapPin,
  FileText,
  ScrollText,
  Settings,
  ShieldAlert,
  UserX,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Permission } from '../auth/permissions'
import { defaultRouteForRole, roleHasPermission } from '../auth/permissions'
import { ADMIN_BASE } from './constants'
import type { Role } from './types'

export type AdminNavItem = {
  to: string
  label: string
  icon: LucideIcon
  permission: Permission
  badge?: 'pendingReports'
}

export type AdminNavGroup = { label: string; items: AdminNavItem[] }

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: 'Kiểm duyệt',
    items: [
      {
        to: 'reports',
        label: 'Báo cáo',
        icon: ShieldAlert,
        permission: 'reports.read',
        badge: 'pendingReports',
      },
      {
        to: 'accounts',
        label: 'Tài khoản bị báo cáo',
        icon: UserX,
        permission: 'accounts.read.flagged',
      },
    ],
  },
  {
    label: 'Quản trị',
    items: [
      {
        to: 'dashboard',
        label: 'Tổng quan',
        icon: LayoutDashboard,
        permission: 'content.analytics',
      },
      { to: 'users', label: 'Người dùng', icon: Users, permission: 'users.read' },
      { to: 'content', label: 'Nội dung', icon: FileText, permission: 'content.analytics' }
      
    ],
  },
]


export function resolveAdminRedirect(from: string | undefined, role: Role): string {
  const fallback = `${ADMIN_BASE}/${defaultRouteForRole(role)}`
  if (!from || !from.startsWith(`${ADMIN_BASE}/`)) return fallback
  if (from.startsWith(`${ADMIN_BASE}/login`)) return fallback
  const segment = from.slice(ADMIN_BASE.length + 1).split(/[/?#]/)[0]
  const item = ADMIN_NAV.flatMap((g) => g.items).find((i) => i.to === segment)
  if (item && !roleHasPermission(role, item.permission)) return fallback
  return from
}


export const BREADCRUMB_LABELS: Record<string, string> = {
  reports: 'Báo cáo',
  content: 'Nội dung',
  users: 'Người dùng',
  accounts: 'Tài khoản bị báo cáo',
  dashboard: 'Tổng quan',
  locations: 'Địa điểm',
  heatmap: 'Bản đồ nhiệt',
  settings: 'Cấu hình',
  'audit-log': 'Nhật ký audit',
  notifications: 'Thông báo',
  login: 'Đăng nhập',
  '403': 'Không đủ quyền',
}
