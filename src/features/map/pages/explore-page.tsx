import { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { AdvancedMarker } from '@vis.gl/react-google-maps'
import { GoogleMapsProvider } from '@/components/map/google-maps-provider'
import { BaseMap } from '@/components/map/base-map'
import type { MapViewState } from '@/components/map/map-types'
import { haversineMeters } from '@/components/map/geo'
import { padBounds } from '@/components/map/geo'
import { useMapViewportQuery } from '../api/map.queries'
import { RadiusControl } from '../components/radius-control'
import { WindowControl } from '../components/window-control'
import { LocateButton } from '../components/locate-button'
import { UserLocationDot } from '../components/user-location-dot'
import { RadiusCircle } from '../components/radius-circle'
import { MapSearchBar } from '../components/map-search-bar'
import { DensityLayer } from '../components/density-layer'
import { PlaceMarkers } from '../components/place-markers'
import { PlaceDetailModal } from '../components/place-detail-modal'
import { SearchResultsPanel } from '../components/search-results-panel'
import { type PerformanceMetrics } from '../components/performance-hud'
import { useMapUrlState } from '../hooks/use-map-url-state'
import { useUserLocation } from '../hooks/use-user-location'
import { MAP_CONFIG } from '../lib/map-config'
import type { GeoPoint, MapPlace, RadiusKm } from '../lib/types'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export default function ExplorePage() {
  const {
    urlState,
    onCameraIdle,
    setRadius,
    setSource,
    setWindow,
    setPlaceId,
    setTopic,
    setSearchQuery,
  } = useMapUrlState()

  const routerLocation = useLocation()
  const [searchParams] = useSearchParams()
  const searchTabParam = searchParams.get('tab') === 'places' ? 'places' : 'posts'
  const isGlobalSearch = searchParams.get('global') === '1'

  const initialPinnedPlace = (
    routerLocation.state as {
      pinnedPlace?: { name: string; location: GeoPoint }
      pinLocationName?: string
    } | null
  )?.pinnedPlace

  const [areaCenter, setAreaCenter] = useState<GeoPoint>(
    initialPinnedPlace?.location ?? urlState.center,
  )
  const [redPinPosition, setRedPinPosition] = useState<GeoPoint | null>(
    initialPinnedPlace?.location ?? null,
  )
  const [searchInputValue, setSearchInputValue] = useState(
    initialPinnedPlace?.name ?? urlState.searchQuery ?? '',
  )
  const [autoFitRadius, setAutoFitRadius] = useState(false)
  const [currentViewport, setCurrentViewport] = useState<MapViewState | null>(null)
  const [totalPostsInView, setTotalPostsInView] = useState<number>(0)
  const [loadedPlaces, setLoadedPlaces] = useState<MapPlace[]>([])
  const [dismissedFocusPlaceId, setDismissedFocusPlaceId] = useState<string | null>(null)
  // Nếu người dùng đã mở sẵn URL có tìm kiếm/địa điểm/toạ độ hoặc đã tương tác với bản đồ, không để auto-GPS nhảy đè tâm & URL
  const hasInitialContext = Boolean(
    urlState.searchQuery || urlState.placeId || urlState.topic || searchParams.get('lat'),
  )
  const [hasUserInteracted, setHasUserInteracted] = useState(hasInitialContext)
  const mapRef = useRef<google.maps.Map | null>(null)
  const handledNavKeyRef = useRef<string | null>(null)

  const applyPinnedLocation = useCallback(
    (map: google.maps.Map, navKey: string, state: {
      pinnedPlace?: { name: string; location: GeoPoint }
      pinLocationName?: string
    } | null) => {
      if (handledNavKeyRef.current === navKey) return

      if (state?.pinnedPlace) {
        handledNavKeyRef.current = navKey
        map.panTo({
          lat: state.pinnedPlace.location.latitude,
          lng: state.pinnedPlace.location.longitude,
        })
        map.setZoom(17)
        return
      }

      const pinLocationName = state?.pinLocationName
      if (pinLocationName && typeof google !== 'undefined' && google.maps?.Geocoder) {
        handledNavKeyRef.current = navKey
        const geocoder = new google.maps.Geocoder()
        void geocoder.geocode({ address: pinLocationName, region: 'VN' }).then((res) => {
          const first = res.results?.[0]
          if (first?.geometry?.location) {
            const target: GeoPoint = {
              latitude: first.geometry.location.lat(),
              longitude: first.geometry.location.lng(),
            }
            setHasUserInteracted(true)
            setSearchInputValue(pinLocationName)
            setAreaCenter(target)
            setRedPinPosition(target)
            if (first.geometry.viewport) {
              map.fitBounds(first.geometry.viewport)
            } else {
              map.panTo({ lat: target.latitude, lng: target.longitude })
              map.setZoom(17)
            }
          }
        })
      }
    },
    [],
  )

  // Đồng bộ ghim đỏ và tên địa điểm trên thanh search khi điều hướng từ PostCard sang ExplorePage
  useEffect(() => {
    const state = routerLocation.state as {
      pinnedPlace?: { name: string; location: GeoPoint }
      pinLocationName?: string
    } | null

    if (state?.pinnedPlace) {
      const { name, location } = state.pinnedPlace
      setHasUserInteracted(true)
      setSearchInputValue(name)
      setAreaCenter(location)
      setRedPinPosition(location)
    } else if (state?.pinLocationName) {
      setSearchInputValue(state.pinLocationName)
    }

    if (mapRef.current && (state?.pinnedPlace || state?.pinLocationName)) {
      applyPinnedLocation(mapRef.current, routerLocation.key, state)
    }
  }, [routerLocation.key, routerLocation.state, applyPinnedLocation])

  // Tính toán địa điểm tiêu điểm gần tâm bản đồ khi zoom >= 17 (mục 6.6)
  // Tuyệt đối không gọi thêm API nào, chỉ dùng danh sách marker đã tải trong bộ nhớ
  const nearestFocusPlace = useMemo<MapPlace | null>(() => {
    if (
      !currentViewport ||
      currentViewport.zoom < MAP_CONFIG.PLACE_FOCUS_MIN_ZOOM ||
      loadedPlaces.length === 0
    ) {
      return null
    }

    let closest: MapPlace | null = null
    let minDistance = Infinity

    for (const place of loadedPlaces) {
      const distance = haversineMeters(currentViewport.center, place.center)
      if (distance <= MAP_CONFIG.PLACE_FOCUS_MAX_DISTANCE_M && distance < minDistance) {
        minDistance = distance
        closest = place
      }
    }

    // Nếu người dùng đã chủ động bấm ẩn địa điểm này thì không hiển thị lại cho đến khi chuyển sang địa điểm khác
    if (closest && closest.id === dismissedFocusPlaceId) {
      return null
    }

    return closest
  }, [currentViewport, loadedPlaces, dismissedFocusPlaceId])

  // Đo lường hiệu năng: map:ready và density-first-paint
  const mountTimeRef = useRef(performance.now())
  const hasRecordedMapReadyRef = useRef(false)
  const userInteractedRef = useRef(false)
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    window: urlState.window,
  })

  // Thu nhận toạ độ GPS
  const handleGpsAcquired = useCallback(
    (point: GeoPoint) => {
      setAreaCenter(point)
      setSource('GPS')
      if (mapRef.current) {
        mapRef.current.panTo({ lat: point.latitude, lng: point.longitude })
      }
    },
    [setSource],
  )

  const { gpsPosition, isLoadingGps, requestGps } = useUserLocation({
    onGpsAcquired: handleGpsAcquired,
    userHasInteracted: hasUserInteracted || hasInitialContext,
  })

  // Xử lý sự kiện idle của bản đồ để đồng bộ tham số URL search params và cập nhật viewport
  const handleMapIdle = useCallback(
    (viewport: MapViewState) => {
      userInteractedRef.current = true
      setHasUserInteracted(true)
      setCurrentViewport(viewport)
      onCameraIdle(viewport.center, viewport.zoom)

      // Ghi nhận mốc map:ready lần đầu tiên
      if (!hasRecordedMapReadyRef.current) {
        hasRecordedMapReadyRef.current = true
        performance.mark('map:ready')
        const readyDuration = performance.now() - mountTimeRef.current
        setMetrics((prev) => ({
          ...prev,
          mapReadyTimeMs: readyDuration,
          resolution: viewport.zoom >= 13 ? 8 : viewport.zoom >= 11 ? 7 : 6,
        }))
      }
    },
    [onCameraIdle],
  )

  // Callback nhận kết quả đo density-first-paint từ DensityLayer
  const handleDensityFirstPaint = useCallback((durationMs: number, cellCount: number, resolution: number) => {
    setMetrics((prev) => ({
      ...prev,
      densityFirstPaintMs: durationMs,
      cellCount,
      resolution,
      window: urlState.window,
    }))
  }, [urlState.window])

  // Callback nhận tổng số bài và ô mật độ khi nạp xong
  const handleDensityLoaded = useCallback((cellCount: number, totalPosts: number, resolution: number) => {
    setTotalPostsInView(totalPosts)
    setMetrics((prev) => ({
      ...prev,
      cellCount,
      resolution,
      window: urlState.window,
    }))
  }, [urlState.window])

  // Xử lý click nút Vị trí của tôi
  const handleLocateMe = useCallback(() => {
    if (gpsPosition) {
      setAreaCenter(gpsPosition)
      setSource('GPS')
      setAutoFitRadius(true)
      toast.success('Đã chuyển về vị trí của bạn')
    } else {
      requestGps()
    }
  }, [gpsPosition, requestGps, setSource])

  // Xử lý thay đổi bán kính khu vực
  const handleRadiusChange = useCallback(
    (nextRadius: RadiusKm) => {
      setRadius(nextRadius)
      setAutoFitRadius(true)
    },
    [setRadius],
  )

  // Truy vấn hợp nhất GET /map/viewport (1 request duy nhất cho cả Heatmap + PlaceMarkers)
  const unifiedViewportQuery = useMemo(() => {
    if (!currentViewport) return null
    const padded = padBounds(currentViewport.bounds, MAP_CONFIG.VIEWPORT_PADDING)
    const isHotspotZoom =
      currentViewport.zoom >= MAP_CONFIG.HOTSPOT_DOT_MIN_ZOOM &&
      currentViewport.zoom < MAP_CONFIG.PLACE_MARKER_MIN_ZOOM
    const includePlaces = currentViewport.zoom >= MAP_CONFIG.HOTSPOT_DOT_MIN_ZOOM
    return {
      bounds: {
        north: Number(padded.north.toFixed(3)),
        south: Number(padded.south.toFixed(3)),
        east: Number(padded.east.toFixed(3)),
        west: Number(padded.west.toFixed(3)),
      },
      zoom: Math.floor(currentViewport.zoom),
      window: urlState.window,
      placeLimit: isHotspotZoom ? MAP_CONFIG.HOTSPOT_DOT_LIMIT : MAP_CONFIG.MAX_PLACE_MARKERS,
      heatLimit: MAP_CONFIG.HEATMAP.MAX_POINTS,
      includePlaces,
    }
  }, [currentViewport, urlState.window])

  const {
    data: viewportData,
    isLoading: isLoadingViewport,
    isFetching: isFetchingViewport,
    isError: isErrorViewport,
    refetch: refetchViewport,
  } = useMapViewportQuery(
    unifiedViewportQuery ?? {
      bounds: { north: 0, south: 0, east: 0, west: 0 },
      zoom: 14,
      window: urlState.window,
    },
    Boolean(unifiedViewportQuery),
  )

  const externalHeatData = useMemo(() => {
    if (!viewportData) return undefined
    return {
      points: viewportData.heatPoints,
      maxWeight: viewportData.maxWeight,
      totalPosts: viewportData.totalPosts,
      window: viewportData.window,
      generatedAt: viewportData.generatedAt,
    }
  }, [viewportData])

  const externalHeatStatus = useMemo(
    () => ({
      isLoading: isLoadingViewport,
      isFetching: isFetchingViewport,
      isError: isErrorViewport,
      refetch: () => {
        void refetchViewport()
      },
    }),
    [isLoadingViewport, isFetchingViewport, isErrorViewport, refetchViewport],
  )

  return (
    <div className="relative size-full h-[calc(100dvh-var(--bottom-nav-h))] overflow-hidden bg-[#e5e3df]">
      <GoogleMapsProvider>
        <BaseMap
          center={areaCenter}
          zoom={urlState.zoom}
          onIdle={handleMapIdle}
          onMapReady={(map) => {
            mapRef.current = map
            if (!map) return
            const state = routerLocation.state as {
              pinnedPlace?: { name: string; location: GeoPoint }
              pinLocationName?: string
            } | null
            applyPinnedLocation(map, routerLocation.key, state)
          }}
          className="size-full"
        >
          {/* Lớp mật độ hoạt động dạng Heatmap */}
          <DensityLayer
            viewport={currentViewport}
            heatData={externalHeatData}
            status={externalHeatStatus}
            onFirstPaint={handleDensityFirstPaint}
            onDensityLoaded={handleDensityLoaded}
          />

          {/* Marker địa điểm (hiển thị số lượng bài viết) */}
          <PlaceMarkers
            viewport={currentViewport}
            places={viewportData?.places}
            onSelectPlace={(placeId) => setPlaceId(placeId)}
            onPlacesLoaded={setLoadedPlaces}
          />

          

          {/* Chấm tròn biểu thị toạ độ GPS của người dùng */}
          <UserLocationDot position={gpsPosition} />

          {/* Marker màu đỏ mặc định của Google Maps khi tìm kiếm địa điểm hoặc mở địa điểm từ PostCard */}
          {redPinPosition && (
            <AdvancedMarker
              position={{ lat: redPinPosition.latitude, lng: redPinPosition.longitude }}
              zIndex={1000}
            />
          )}

          {/* Vòng tròn bán kính quanh tâm khu vực */}
          <RadiusCircle
            center={areaCenter}
            radiusKm={urlState.radiusKm}
            autoFit={autoFitRadius}
            onAutoFitComplete={() => setAutoFitRadius(false)}
          />
        </BaseMap>

        {/* Modal chi tiết địa điểm (Pha 3/3B) - Đặt ngoài cây bản đồ để không làm re-render BaseMap */}
        {/* Quy tắc một panel mỗi lúc: Chỉ mở khi không mở topic và không mở tìm kiếm */}
        <PlaceDetailModal
          placeId={urlState.placeId || null}
          isOpen={Boolean(urlState.placeId && !urlState.topic && !urlState.searchQuery)}
          onClose={() => setPlaceId(null)}
          statsWindow={urlState.window}
        />

        {/* Bảng kết quả tìm kiếm trên bản đồ (Pha 6) - MapSidePanel không overlay */}
        <SearchResultsPanel
          isOpen={Boolean(urlState.searchQuery)}
          onClose={() => {
            setSearchQuery(null, null)
          }}
          query={urlState.searchQuery || ''}
          placeId={urlState.placeId || null}
          placeName={
            loadedPlaces.find((p) => p.id === urlState.placeId)?.name ||
            (urlState.placeId ? urlState.searchQuery : null)
          }
          areaCenter={areaCenter}
          radiusKm={urlState.radiusKm}
          initialTab={searchTabParam}
          globalScope={isGlobalSearch}
          onSelectPlace={(place) => {
            setHasUserInteracted(true)
            const currentZoom = mapRef.current?.getZoom() ?? currentViewport?.zoom ?? urlState.zoom
            const targetZoom = currentZoom < 17 ? 17 : currentZoom
            setAreaCenter(place.center)
            setPlaceId(place.id, place.center, targetZoom)
            if (mapRef.current) {
              mapRef.current.panTo({ lat: place.center.latitude, lng: place.center.longitude })
              if (currentZoom < 17) {
                mapRef.current.setZoom(17)
              }
            }
          }}
        />

        {/* Lớp giao diện nổi phía trên */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col justify-between gap-3 p-3 sm:flex-row sm:items-start sm:p-4">
          {/* Góc trên bên trái: Thanh tìm kiếm Google Places Autocomplete & Tuỳ chọn bán kính */}
          <div className="pointer-events-auto flex flex-col gap-2.5">
            <MapSearchBar
              value={searchInputValue}
              onChange={(val) => {
                setHasUserInteracted(true)
                setSearchInputValue(val)
                if (!val) {
                  setRedPinPosition(null)
                }
              }}
              onSelectGooglePlace={({ name, location, viewport }) => {
                setHasUserInteracted(true)
                // Giữ tên địa điểm trên thanh search để người dùng có thể bấm nút X xoá ghim đỏ bất cứ lúc nào
                setSearchInputValue(name)
                setPlaceId(null)
                setSearchQuery(null, null)
                setAreaCenter(location)
                setRedPinPosition(location)

                if (mapRef.current) {
                  if (viewport) {
                    mapRef.current.fitBounds(viewport)
                  } else {
                    mapRef.current.panTo({ lat: location.latitude, lng: location.longitude })
                    mapRef.current.setZoom(17)
                  }
                }
              }}
            />
            <RadiusControl
              value={urlState.radiusKm}
              onChange={handleRadiusChange}
            />
          </div>

          {/* Góc trên bên phải: Nút định vị GPS & Bộ chọn khoảng thời gian */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            {/* <DensityModeControl
              value={urlState.densityMode}
              onChange={setDensityMode}
            /> */}
            <LocateButton
              onClick={handleLocateMe}
              isActive={urlState.source === 'GPS'}
              loading={isLoadingGps}
            />
            <WindowControl
              value={urlState.window}
              onChange={setWindow}
            />
          </div>
        </div>

        {/* Lớp giao diện nổi phía dưới */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex items-end justify-between px-3 sm:px-4">
          {/* Góc dưới bên trái: Bảng chú giải thang màu mật độ (Heatmap / H3) */}
          <div
            className={cn(
              'pointer-events-auto transition-transform duration-300 ease-in-out',
              Boolean(urlState.placeId || urlState.topic || urlState.searchQuery) &&
                'lg:translate-x-[calc(clamp(20rem,33%,26rem)+0.75rem)]',
            )}
          >
            {/* <DensityLegend
              window={urlState.window}
              mode={urlState.densityMode}
              totalPosts={totalPostsInView}
              className="max-w-[220px]"
            /> */}
          </div>

          {/* Góc dưới bên phải: Bảng theo dõi hiệu năng (Performance HUD) */}
          {/* <PerformanceHUD metrics={metrics} /> */}
        </div>
      </GoogleMapsProvider>
    </div>
  )
}
