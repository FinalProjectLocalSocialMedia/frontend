import { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { GoogleMapsProvider } from '@/components/map/google-maps-provider'
import { BaseMap } from '@/components/map/base-map'
import { useTheme } from '@/components/theme-provider'
import { HtmlOverlayMarker } from '@/components/map/html-overlay-marker'
import {
  MAP_STYLE_DARK_MINIMAL,
  MAP_STYLE_DARK_WITH_POI,
  MAP_STYLE_LIGHT_MINIMAL,
} from '@/components/map/map-styles'
import type { MapViewState } from '@/components/map/map-types'
import { padBounds } from '@/components/map/geo'
import { useMapViewportQuery } from '../api/map.queries'
import { RadiusControl } from '../components/radius-control'
import { WindowControl } from '../components/window-control'
import { LocateButton } from '../components/locate-button'
import { UserLocationDot } from '../components/user-location-dot'
import { RadiusCircle } from '../components/radius-circle'
import { MapSearchBar } from '../components/map-search-bar'
import { Eye, EyeOff, Hexagon, Moon, Sun } from 'lucide-react'
import { DensityLayer } from '../components/density-layer'
import { DensityLegend } from '../components/density-legend'
import { H3GridControl } from '../components/h3-grid-control'
import { H3GridOverlay, type H3GridDemoMode, type H3GridStats } from '../components/h3-grid-overlay'
import { PlaceMarkers } from '../components/place-markers'
import { PlaceDetailModal } from '../components/place-detail-modal'
import { type PerformanceMetrics } from '../components/performance-hud'
import { useMapUrlState } from '../hooks/use-map-url-state'
import { useUserLocation } from '../hooks/use-user-location'
import { MAP_CONFIG } from '../lib/map-config'
import type { GeoPoint, MapPlace, RadiusKm } from '../lib/types'
import { toast } from 'sonner'

export default function ExplorePage() {
  const {
    urlState,
    onCameraIdle,
    setRadius,
    setSource,
    setWindow,
    setPlaceId,
    setSearchQuery,
  } = useMapUrlState()

  const routerLocation = useLocation()
  const [searchParams] = useSearchParams()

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
  const { resolvedTheme } = useTheme()
  const [autoFitRadius, setAutoFitRadius] = useState(false)
  const [mapColorScheme, setMapColorScheme] = useState<'LIGHT' | 'DARK'>(
    resolvedTheme === 'dark' ? 'DARK' : 'LIGHT',
  )
  const [hideDefaultPoi, setHideDefaultPoi] = useState(true)
  const [showH3Grid, setShowH3Grid] = useState(false)
  const [h3GridMode, setH3GridMode] = useState<H3GridDemoMode>('VIEWPORT')
  const [h3GridResolution, setH3GridResolution] = useState<number>(6)
  const [h3GridCompact, setH3GridCompact] = useState(false)
  const [h3GridStats, setH3GridStats] = useState<H3GridStats | null>(null)
  const [currentViewport, setCurrentViewport] = useState<MapViewState | null>(null)

  useEffect(() => {
    setMapColorScheme(resolvedTheme === 'dark' ? 'DARK' : 'LIGHT')
  }, [resolvedTheme])

  const activeMapStyles = useMemo(() => {
    if (mapColorScheme === 'DARK') {
      return hideDefaultPoi ? MAP_STYLE_DARK_MINIMAL : MAP_STYLE_DARK_WITH_POI
    }
    return hideDefaultPoi ? MAP_STYLE_LIGHT_MINIMAL : []
  }, [mapColorScheme, hideDefaultPoi])
  const [totalPostsInView, setTotalPostsInView] = useState<number>(0)
  const [, setLoadedPlaces] = useState<MapPlace[]>([])
  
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

  const mountTimeRef = useRef(performance.now())
  const hasRecordedMapReadyRef = useRef(false)
  const userInteractedRef = useRef(false)
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    window: urlState.window,
  })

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

  // Luôn đồng bộ tâm vòng bán kính về vị trí GPS hiện tại nếu người dùng chưa ghim/tìm địa điểm khác
  useEffect(() => {
    if (gpsPosition && !redPinPosition) {
      setAreaCenter(gpsPosition)
    }
  }, [gpsPosition, redPinPosition])

  const handleMapIdle = useCallback(
    (viewport: MapViewState) => {
      // Không coi sự kiện idle đầu tiên lúc khởi tạo Google Maps là tương tác của người dùng
      // (nếu gán true ngay sẽ chặn callback GPS tự động căn tâm khi GPS trả về sau vài trăm ms)
      if (hasRecordedMapReadyRef.current) {
        userInteractedRef.current = true
        setHasUserInteracted(true)
      }
      setCurrentViewport(viewport)
      onCameraIdle(viewport.center, viewport.zoom)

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

  
  const handleDensityFirstPaint = useCallback((durationMs: number, cellCount: number, resolution: number) => {
    setMetrics((prev) => ({
      ...prev,
      densityFirstPaintMs: durationMs,
      cellCount,
      resolution,
      window: urlState.window,
    }))
  }, [urlState.window])

 
  const handleDensityLoaded = useCallback((cellCount: number, totalPosts: number, resolution: number) => {
    setTotalPostsInView(totalPosts)
    setMetrics((prev) => ({
      ...prev,
      cellCount,
      resolution,
      window: urlState.window,
    }))
  }, [urlState.window])

  
  const handleLocateMe = useCallback(() => {
    setRedPinPosition(null)
    setSearchInputValue('')
    if (gpsPosition) {
      setAreaCenter(gpsPosition)
      setSource('GPS')
      setAutoFitRadius(true)
      toast.success('Đã chuyển về vị trí của bạn')
    } else {
      requestGps()
    }
  }, [gpsPosition, requestGps, setSource])

  
  const handleRadiusChange = useCallback(
    (nextRadius: RadiusKm) => {
      setRadius(nextRadius)
      setAutoFitRadius(true)
    },
    [setRadius],
  )

  // GET /map/viewport 
  const viewportQuery = useMemo(() => {
    if (!currentViewport) return null
    const padded = padBounds(currentViewport.bounds, MAP_CONFIG.VIEWPORT_PADDING)
    const normalizedZoom = Math.floor(currentViewport.zoom)
    const includePlaces = normalizedZoom >= MAP_CONFIG.PLACE_MARKER_MIN_ZOOM
    return {
      bounds: {
        north: Number(padded.north.toFixed(3)),
        south: Number(padded.south.toFixed(3)),
        east: Number(padded.east.toFixed(3)),
        west: Number(padded.west.toFixed(3)),
      },
      zoom: normalizedZoom,
      window: urlState.window,
      placeLimit: MAP_CONFIG.MAX_PLACE_MARKERS,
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
    viewportQuery ?? {
      bounds: { north: 0, south: 0, east: 0, west: 0 },
      zoom: 14,
      window: urlState.window,
    },
    Boolean(viewportQuery),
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
    <div className="relative size-full h-[calc(100dvh-var(--bottom-nav-h))] overflow-hidden bg-[#e5e3df] dark:bg-[#242f3e]">
      <GoogleMapsProvider>
        <BaseMap
          center={currentViewport?.center ?? areaCenter}
          zoom={currentViewport?.zoom ?? urlState.zoom}
          styles={activeMapStyles}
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
          
          <DensityLayer
            viewport={currentViewport}
            heatData={externalHeatData}
            status={externalHeatStatus}
            onFirstPaint={handleDensityFirstPaint}
            onDensityLoaded={handleDensityLoaded}
          />

          <H3GridOverlay
            enabled={showH3Grid}
            mode={h3GridMode}
            resolution={h3GridResolution}
            compact={h3GridCompact}
            viewport={currentViewport}
            center={areaCenter}
            radiusKm={urlState.radiusKm}
            onStatsChange={setH3GridStats}
          />

        
          <PlaceMarkers
            viewport={currentViewport}
            places={viewportData?.places}
            onSelectPlace={(placeId) => setPlaceId(placeId)}
            onPlacesLoaded={setLoadedPlaces}
          />

          <UserLocationDot position={gpsPosition} />

          
          {redPinPosition && (
            <HtmlOverlayMarker
              position={{ lat: redPinPosition.latitude, lng: redPinPosition.longitude }}
              anchor="bottom"
              zIndex={1000}
            />
          )}

          
          <RadiusCircle
            center={areaCenter}
            radiusKm={urlState.radiusKm}
            autoFit={autoFitRadius}
            onAutoFitComplete={() => setAutoFitRadius(false)}
          />
        </BaseMap>

        <PlaceDetailModal
          placeId={urlState.placeId || null}
          isOpen={Boolean(urlState.placeId && !urlState.topic && !urlState.searchQuery)}
          onClose={() => setPlaceId(null)}
          statsWindow={urlState.window}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col justify-between gap-3 p-3 sm:flex-row sm:items-start sm:p-4">
         
          <div className="pointer-events-auto flex flex-col gap-2.5">
            <MapSearchBar
              value={searchInputValue}
              onChange={(val) => {
                setHasUserInteracted(true)
                setSearchInputValue(val)
                if (!val) {
                  setRedPinPosition(null)
                  if (gpsPosition) {
                    setAreaCenter(gpsPosition)
                  }
                }
              }}
              onSelectGooglePlace={({ name, location, viewport }) => {
                setHasUserInteracted(true)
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

          
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            <LocateButton
              onClick={handleLocateMe}
              isActive={urlState.source === 'GPS'}
              loading={isLoadingGps}
            />
            <WindowControl
              value={urlState.window}
              onChange={setWindow}
            />
            <button
              type="button"
              onClick={() => setShowH3Grid((prev) => !prev)}
              title={showH3Grid ? 'Ẩn lưới lục giác H3' : 'Bật lưới lục giác H3 minh hoạ'}
              aria-pressed={showH3Grid}
              className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium shadow-md backdrop-blur-md transition-colors cursor-pointer ${
                showH3Grid
                  ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'border-border/80 bg-background/95 text-foreground hover:bg-muted'
              }`}
            >
              <Hexagon className="size-3.5" />
              <span className="hidden sm:inline">Lưới H3</span>
            </button>
            <button
              type="button"
              onClick={() => setHideDefaultPoi((prev) => !prev)}
              title={
                hideDefaultPoi
                  ? 'Đang ẩn POI mặc định của Google Maps — Nhấn để hiện lại'
                  : 'Đang hiện POI mặc định của Google Maps — Nhấn để ẩn cho gọn'
              }
              aria-pressed={hideDefaultPoi}
              className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium shadow-md backdrop-blur-md transition-colors cursor-pointer ${
                hideDefaultPoi
                  ? 'border-border/80 bg-background/95 text-foreground hover:bg-muted'
                  : 'border-primary/60 bg-primary/10 text-primary hover:bg-primary/15'
              }`}
            >
              {hideDefaultPoi ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              <span className="hidden sm:inline">{hideDefaultPoi ? 'Ẩn POI' : 'Hiện POI'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMapColorScheme((prev) => (prev === 'LIGHT' ? 'DARK' : 'LIGHT'))}
              title={mapColorScheme === 'LIGHT' ? 'Chuyển bản đồ sang chế độ tối' : 'Chuyển bản đồ sang chế độ sáng'}
              aria-label="Chuyển chế độ sáng/tối của bản đồ"
              className="flex size-9 items-center justify-center rounded-full border border-border/80 bg-background/95 text-foreground shadow-md backdrop-blur-md transition-colors hover:bg-muted cursor-pointer"
            >
              {mapColorScheme === 'LIGHT' ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </button>
          </div>
        </div>

        
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex items-end justify-between gap-3 px-3 sm:px-4">
          <div className="pointer-events-auto">
            {showH3Grid && (
              <H3GridControl
                mode={h3GridMode}
                onModeChange={setH3GridMode}
                resolution={h3GridResolution}
                onResolutionChange={setH3GridResolution}
                compact={h3GridCompact}
                onCompactChange={setH3GridCompact}
                radiusKm={urlState.radiusKm}
                stats={h3GridStats}
                onClose={() => setShowH3Grid(false)}
              />
            )}
          </div>
          <div className="pointer-events-auto">
            <DensityLegend
              window={urlState.window}
              mode={urlState.densityMode}
              totalPosts={totalPostsInView}
              className="max-w-[220px]"
            />
          </div>
        </div>
      </GoogleMapsProvider>
    </div>
  )
}
