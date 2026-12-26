import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Flame, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PostSearchForm } from '@/features/post/components/post-search-form'
import { NearbyMiniMapCard } from '@/features/post/components/nearby-mini-map-card'

import { useTrendingPostsQuery, useTrendingKeywordsQuery } from '@/features/post/api/trending-queries'
import { useQuery } from '@tanstack/react-query'
import { Spinner } from '@/components/ui/spinner'
import { useUserLocation } from '@/features/map/hooks/use-user-location'
import { MAP_CONFIG } from '@/features/map/lib/map-config'
import type { RadiusKm } from '@/features/map/lib/types'
import { getPlaceFromGeoPoint, resolveReverseGeocodeAnchor } from '../api/google-map-api'
import { PostCard } from '../components/post-card'
import type { PostSearchItem } from '@/features/post/types/post'
import type { TrendingPostDto } from '../types/trending'


import { NearbyFeed } from '../components/nearby-feed'
import { FollowingFeed } from '../components/following-feed'
import { TrendingFeed } from '../components/trending-feed'

type FeedTab = 'nearby' | 'following' | 'trending'

function parseFeedTab(raw: string | null): FeedTab {
  if (raw === 'following' || raw === 'trending') return raw
  return 'nearby'
}

const MAP_LAST_VIEW_STORAGE_KEY = 'nearby_map_last_view'

function readSavedRadiusKm(): RadiusKm {
  if (typeof window === 'undefined') return MAP_CONFIG.DEFAULT_RADIUS_KM
  try {
    const raw = localStorage.getItem(MAP_LAST_VIEW_STORAGE_KEY)
    if (!raw) return MAP_CONFIG.DEFAULT_RADIUS_KM
    const parsed = JSON.parse(raw) as { radiusKm?: unknown }
    const val = Number(parsed?.radiusKm) as RadiusKm
    if (MAP_CONFIG.RADIUS_OPTIONS_KM.includes(val)) {
      return val
    }
  } catch {
    // ignore malformed localStorage
  }
  return MAP_CONFIG.DEFAULT_RADIUS_KM
}

function saveRadiusKm(nextRadius: RadiusKm) {
  if (typeof window === 'undefined') return
  try {
    const raw = localStorage.getItem(MAP_LAST_VIEW_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    localStorage.setItem(
      MAP_LAST_VIEW_STORAGE_KEY,
      JSON.stringify({ ...parsed, radiusKm: nextRadius }),
    )
  } catch {
    // ignore storage quota errors
  }
}

export default function HomeFeed() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = parseFeedTab(searchParams.get('tab'))
  const [radiusKm, setRadiusKm] = useState<RadiusKm>(readSavedRadiusKm)

  const handleRadiusChange = (nextRadius: RadiusKm) => {
    setRadiusKm(nextRadius)
    saveRadiusKm(nextRadius)
  }

  const { gpsPosition, isLoadingGps, gpsError, requestGps } = useUserLocation({})
  const geocodeAnchor = resolveReverseGeocodeAnchor(gpsPosition)
  const userLocation = useQuery({
    queryKey: ['user-location', geocodeAnchor?.latitude, geocodeAnchor?.longitude],
    queryFn: async () => {
      if (!geocodeAnchor) return null
      return getPlaceFromGeoPoint(geocodeAnchor)
    },
    enabled: !!geocodeAnchor,
    staleTime: Infinity,
  })

  const trendingPostsQuery = useTrendingPostsQuery(undefined, activeTab === 'trending')
  const trendingKeywordsParams = useMemo(
    () => ({
      limit: 8,
      ...(gpsPosition
        ? {
            latitude: gpsPosition.latitude,
            longitude: gpsPosition.longitude,
            radiusKm,
          }
        : {}),
    }),
    [gpsPosition, radiusKm],
  )
  const trendingKeywordsQuery = useTrendingKeywordsQuery(trendingKeywordsParams)





  const handleTabChange = (nextValue: string) => {
    const tab = parseFeedTab(nextValue)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (tab === 'nearby') {
          next.delete('tab')
        } else {
          next.set('tab', tab)
        }
        return next
      },
      { replace: true },
    )
  }



  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:px-10 lg:py-8">
      <section>
        <header className="mb-5">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Bảng tin</h1>
        </header>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="flex flex-col">
          <TabsList className="mb-5 h-10 w-full sm:w-fit">
            <TabsTrigger value="nearby" className="flex items-center gap-1.5 px-4">
              <MapPin className="size-4" />
              Gần bạn
            </TabsTrigger>
            <TabsTrigger value="following" className="px-4">Đang theo dõi</TabsTrigger>
            <TabsTrigger value="trending" className="flex items-center gap-1.5 px-4">
              <Flame className="size-4 text-orange-500" />
              Thịnh hành 🔥
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: GẦN BẠN */}
          <TabsContent value="nearby" className="mt-0">
            <NearbyFeed
              gpsPosition={gpsPosition}
              radiusKm={radiusKm}
              onRadiusChange={handleRadiusChange}
              isLoadingGps={isLoadingGps}
              gpsError={gpsError}
              requestGps={requestGps}
              userLocation={userLocation}
              activeTab={activeTab}
            />
          </TabsContent>

          {/* TAB 2: ĐANG THEO DÕI */}
          <TabsContent value="following" className="mt-0">
            <FollowingFeed
              activeTab={activeTab}
            />
          </TabsContent>

          {/* TAB 3: THỊNH HÀNH (TRENDING REDIS) */}
          <TabsContent value="trending" className="mt-0 flex flex-col gap-4">
            <TrendingFeed
              trendingPostsQuery={trendingPostsQuery}
            />
          </TabsContent>
        </Tabs>
      </section>

      <aside className="hidden flex-col gap-5 lg:flex lg:pt-[76px]">
        <PostSearchForm />
        <NearbyMiniMapCard gpsPosition={gpsPosition} />
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Xu hướng nổi bật</h2>
            <Flame className="size-4 text-orange-500" />
          </div>

          {trendingKeywordsQuery.isLoading && (
            <div className="flex justify-center py-6">
              <Spinner className="size-5" />
            </div>
          )}

          {trendingKeywordsQuery.isError && (
            <p className="text-xs text-muted-foreground">Không thể tải xu hướng.</p>
          )}

          {!trendingKeywordsQuery.isLoading &&
            !trendingKeywordsQuery.isError &&
            (trendingKeywordsQuery.data?.length ?? 0) === 0 && (
              <p className="text-xs text-muted-foreground">Chưa có từ khóa xu hướng nào.</p>
            )}

          {trendingKeywordsQuery.data?.map((item) => {
            const cleanKeyword = item.keyword.replace(/^#+/, '').trim()
            const displayTag = `#${cleanKeyword}`
            return (
              <Link
                key={item.keyword}
                to={`/search?q=${encodeURIComponent(cleanKeyword)}&global=1`}
                className="mb-3 block rounded-lg p-2 text-left transition-colors hover:bg-muted/50"
              >
                <p className="text-sm font-semibold hover:text-primary">{displayTag}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.score > 0 ? `${item.score.toFixed(1)} điểm tương tác` : 'Mới nổi'}
                </p>
              </Link>
            )
          })}
        </section>
      </aside>
    </div>
  )
}

