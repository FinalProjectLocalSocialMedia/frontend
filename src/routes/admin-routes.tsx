import { useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Route, Routes } from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { createAdminQueryClient } from '../features/admin-moderation/api/query-client'
import { AuthProvider } from '../features/admin-moderation/auth/auth-context'
import {
  AdminIndexRedirect,
  RequireAuth,
  RequirePermission,
} from '../features/admin-moderation/auth/guards'
import { AdminLayout } from '../features/admin-moderation/components/admin-layout'
import { ComingSoon } from '../features/admin-moderation/components/coming-soon'
import AdminNotFoundPage from '../features/admin-moderation/pages/admin-not-found-page'
import ForbiddenPage from '../features/admin-moderation/pages/forbidden-page'
import StaffLoginPage from '../features/admin-moderation/pages/staff-login-page'
import { ContentReportDetailPage } from '../features/moderation/pages/content-report-detail-page'
import { FlaggedAccountsPage } from '../features/moderation/pages/flagged-accounts-page'
import { ReportsPage } from '../features/moderation/pages/reports-page'
import { ContentOverviewPage } from '../features/admin/pages/content-overview-page'
import { DashboardPage } from '../features/admin/pages/dashboard-page'
import { UserDetailPage } from '../features/admin/pages/user-detail-page'
import { UsersPage } from '../features/admin/pages/users-page'

/**
 * Root Router cho toàn bộ khu vực Quản trị & Kiểm duyệt (`/admin/*`).
 * Cung cấp QueryClient độc lập, AuthProvider khôi phục phiên và bảo vệ quyền hạn.
 */
export default function AdminRoutes() {
  const [queryClient] = useState(createAdminQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Routes>
            {/* Các trang công khai trong khu vực admin */}
            <Route path="login" element={<StaffLoginPage />} />
            <Route path="403" element={<ForbiddenPage />} />

            {/* Các trang yêu cầu đăng nhập nhân viên */}
            <Route
              element={
                <RequireAuth loginPath="/admin/login" allowedRoles={['ADMIN', 'MODERATOR']} />
              }
            >
              <Route element={<AdminLayout />}>
                {/* Trang gốc /admin tự động chuyển hướng theo vai trò (mục 5.3) */}
                <Route index element={<AdminIndexRedirect />} />

                {/* Nhóm Kiểm duyệt: Báo cáo vi phạm  */}
                <Route element={<RequirePermission permission="reports.read" />}>
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="reports/:id" element={<ContentReportDetailPage />} />
                  <Route path="reports/content/:id" element={<ContentReportDetailPage />} />
                  <Route path="reports/users/:id" element={<ContentReportDetailPage />} />
                </Route>

                {/* Nhóm Kiểm duyệt: Tài khoản bị báo cáo  */}
                <Route element={<RequirePermission permission="accounts.read.flagged" />}>
                  <Route path="accounts" element={<FlaggedAccountsPage />} />
                </Route>

                {/* Nhóm Quản trị: Tổng quan & Nội dung  */}
                <Route element={<RequirePermission permission="content.analytics" />}>
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="content" element={<ContentOverviewPage />} />
                </Route>

                {/* Nhóm Quản trị: Người dùng  */}
                <Route element={<RequirePermission permission="users.read" />}>
                  <Route path="users" element={<UsersPage />} />
                  <Route path="users/:id" element={<UserDetailPage />} />
                </Route>

                {/* Nhóm Quản trị: Địa điểm  */}
                <Route element={<RequirePermission permission="locations.manage" />}>
                  <Route
                    path="locations"
                    element={
                      <ComingSoon
                        title="Quản lý địa điểm"
                        description="Danh mục địa điểm, toạ độ địa lý và bán kính hoạt động."
                        phaseText="Chức năng quản lý địa điểm sẽ được hoàn thiện ở Pha 8."
                      />
                    }
                  />
                </Route>
                <Route path="*" element={<AdminNotFoundPage />} />
              </Route>
            </Route>

            {/* Route không tồn tại ngoài khu vực admin */}
            <Route path="*" element={<AdminNotFoundPage />} />
          </Routes>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
