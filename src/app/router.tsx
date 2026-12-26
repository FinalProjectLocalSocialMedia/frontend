import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/app-layout'
import { Spinner } from '@/components/ui/spinner'
import NotFoundPage from '@/pages/not-found'
import { ProfilePage } from '@/components/profile-page'
import HomeFeed from '@/features/post/pages/home-feed'
import PostDetail from '@/features/post/pages/post-detail'
import PostSearch from '@/features/post/pages/post-search'
import { ChatPage } from '@/features/chat/pages/chat-page'
import { NotificationPage } from '@/features/notification/pages/notification-page'
import AuthPage from '@/features/auth/pages/auth-page'

import { RequireAuth } from '@/features/auth/components/guards'
import { preloadExplorePage } from '@/lib/preload-explore'

const AdminRoutes = lazy(() => import('@/routes/admin-routes'))
const ExplorePage = lazy(
  () =>
    preloadExplorePage() as Promise<{
      default: React.ComponentType
    }>,
)

export function AppRouter() {
  return (
    <Routes>
      {/* Khu vực quản trị & kiểm duyệt (Lazy chunk riêng) */}
      <Route
        path="admin/*"
        element={
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center">
                <Spinner className="size-6 text-primary" />
              </div>
            }
          >
            <AdminRoutes />
          </Suspense>
        }
      />

      {/* Giao diện chung của người dùng (Sidebar trên desktop, header + bottom nav trên mobile) */}
      <Route element={<AppLayout />}>
        <Route index element={<HomeFeed />} />
        <Route path="posts/:postId" element={<PostDetail />} />
        <Route path="search" element={<PostSearch />} />
        <Route
          path="explore"
          element={
            <Suspense
              fallback={
                <div className="flex h-[calc(100dvh-var(--bottom-nav-h))] w-full items-center justify-center bg-[#e5e3df] dark:bg-[#242f3e]">
                  <Spinner className="size-6 text-primary" />
                </div>
              }
            >
              <ExplorePage />
            </Suspense>
          }
        />

        {/* Các trang yêu cầu đăng nhập: Notifications, Messages (Chat), Profile */}
        <Route element={<RequireAuth loginPath="/login" />}>
          <Route path="messages" element={<ChatPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="profile/:userId" element={<ProfilePage />} />
          <Route path="notifications" element={<NotificationPage />} />
        </Route>

        <Route path="login" element={<AuthPage initialMode="login" />} />
        <Route path="register" element={<AuthPage initialMode="register" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
