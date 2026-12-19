import { useEffect, useMemo, useRef } from 'react'
import { useDeckLayers } from '@/components/map/deck-overlay'
import { buildHeatmapLayer, radiusPixelsForZoom } from '@/components/map/heatmap-layers'
import type { HeatPointsResponse, MapViewState } from '../lib/types'
import { DensityStatus } from './density-status'

export type DensityLayerProps = {
  viewport: MapViewState | null
  heatData?: HeatPointsResponse
  status: {
    isLoading: boolean
    isFetching: boolean
    isError: boolean
    refetch: () => void
  }
  onFirstPaint?: (durationMs: number, pointCount: number, resolution: number) => void
  onDensityLoaded?: (pointCount: number, totalPosts: number, resolution: number) => void
}

/**
 * Lớp hiển thị mật độ hoạt động dạng Heatmap trên Google Map.
 * - Nhận dữ liệu điểm nhiệt đã gộp từ /map/viewport (ExplorePage)
 * - Đăng ký duy nhất layer 'density' vào GoogleMapsOverlay thông qua useDeckLayers
 * - Tính radiusPixels theo mức zoom và vĩ độ hiện tại
 * - Đo lường thời gian 'map:density-first-paint' và hiển thị trạng thái qua DensityStatus
 */
export function DensityLayer({
  viewport,
  heatData,
  status,
  onFirstPaint,
  onDensityLoaded,
}: DensityLayerProps) {
  const hasRecordedFirstPaintRef = useRef(false)
  const mountTimeRef = useRef(performance.now())

  // Báo cáo số liệu và đo lường first paint khi dữ liệu tải xong
  useEffect(() => {
    if (!heatData) return

    onDensityLoaded?.(heatData.points.length, heatData.totalPosts, 0)
    if (!hasRecordedFirstPaintRef.current && heatData.points.length > 0) {
      hasRecordedFirstPaintRef.current = true
      performance.mark('map:density-first-paint')
      const durationMs = performance.now() - mountTimeRef.current
      onFirstPaint?.(durationMs, heatData.points.length, 0)
    }
  }, [heatData, onFirstPaint, onDensityLoaded])

  // Khởi tạo HeatmapLayer của deck.gl
  const activeDeckLayer = useMemo(() => {
    if (!viewport || !heatData || heatData.points.length === 0) {
      return null
    }

    try {
      const radiusPixels = radiusPixelsForZoom(viewport.zoom, viewport.center.latitude)
      return buildHeatmapLayer(heatData.points, {
        id: 'density-heatmap',
        radiusPixels,
      })
    } catch (err) {
      console.error('Lỗi khi dựng HeatmapLayer:', err)
      return null
    }
  }, [heatData, viewport?.zoom, viewport?.center.latitude])

  // Đăng ký layer vào registry DeckOverlay duy nhất với ID 'density'
  useDeckLayers('density', activeDeckLayer ? [activeDeckLayer] : [])

  return (
    <DensityStatus
      isFetching={status.isFetching || status.isLoading}
      isError={status.isError}
      isEmpty={Boolean(heatData && heatData.points.length === 0)}
      onRetry={status.refetch}
    />
  )
}
