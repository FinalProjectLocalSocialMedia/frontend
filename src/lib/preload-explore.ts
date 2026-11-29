let explorePreloadPromise: Promise<unknown> | null = null

/**
 * Tải trước (preload) JS chunk của trang ExplorePage (`@/features/map/pages/explore-page`)
 * bao gồm Deck.gl, H3 và Google Maps components trong nền.
 * Hàm này idempotent (gọi nhiều lần cũng chỉ tải đúng 1 lần).
 */
export function preloadExplorePage(): Promise<unknown> {
  if (!explorePreloadPromise) {
    explorePreloadPromise = import('@/features/map/pages/explore-page').catch((err) => {
      // Nếu lỗi mạng tạm thời thì xoá promise để lần hover/click sau có thể thử lại
      explorePreloadPromise = null
      throw err
    })
  }
  return explorePreloadPromise
}
