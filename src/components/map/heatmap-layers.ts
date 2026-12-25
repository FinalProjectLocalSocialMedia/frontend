import { HeatmapLayer } from '@deck.gl/aggregation-layers'
import { cellToLatLng, isValidCell } from 'h3-js'
import { MAP_CONFIG } from '@/features/map/lib/map-config'
import type { DensityCell, HeatPoint } from '@/features/map/lib/types'

export type ColorRGBA = [number, number, number, number]

export type HeatmapLayerOptions = {
  id?: string
  radiusPixels: number
  intensity?: number
  opacity?: number
  threshold?: number
  colorRange?: ColorRGBA[]
  colorDomain?: [number, number] | null
  debounceTimeout?: number
}

/**
 * Tính bán kính nhiệt theo pixel phụ thuộc vào mức zoom:
 * - Zoom nhỏ (<= 9): bán kính rộng nhất (RADIUS_PX_MAX = 70px) để các vùng hoạt động tỏa đều, bao quát rõ.
 * - Zoom lớn (>= 17): thu gọn dần về RADIUS_PX_MIN (36px) để quầng nhiệt bám gọn từng địa điểm.
 */
export function radiusPixelsForZoom(zoom: number, _latitude?: number): number {
  const minZoom = MAP_CONFIG.MIN_ZOOM
  const maxZoomRef = 17
  const t = Math.min(1, Math.max(0, (zoom - minZoom) / (maxZoomRef - minZoom)))
  const rawPixels =
    MAP_CONFIG.HEATMAP.RADIUS_PX_MAX -
    t * (MAP_CONFIG.HEATMAP.RADIUS_PX_MAX - MAP_CONFIG.HEATMAP.RADIUS_PX_MIN)

  return Math.min(
    MAP_CONFIG.HEATMAP.RADIUS_PX_MAX,
    Math.max(MAP_CONFIG.HEATMAP.RADIUS_PX_MIN, Math.round(rawPixels)),
  )
}


// Tính cường độ hiển thị Heatmap theo mức zoom và mức chênh lệch ngoại lệ của dữ liệu:
 
export function intensityForZoom(zoom: number, points?: HeatPoint[]): number {
  const low = MAP_CONFIG.HEATMAP.INTENSITY_LOW_ZOOM
  const base = MAP_CONFIG.HEATMAP.INTENSITY

  let zoomIntensity: number
  if (zoom <= 11) {
    zoomIntensity = low
  } else if (zoom >= 14) {
    zoomIntensity = base
  } else {
    const t = (zoom - 11) / (14 - 11)
    zoomIntensity = low - t * (low - base)
  }

  // Nếu trong viewport có điểm ngoại lệ cao hơn nhiều so với P85, tự động nâng nhẹ intensity để bù
  let outlierBoost = 1
  if (points && points.length >= 5) {
    const sorted = points
      .map((p) => transformWeight(p.weight))
      .filter((w) => w > 0)
      .sort((a, b) => a - b)
    if (sorted.length >= 5) {
      const p85 = quantile(sorted, 0.85)
      const maxW = sorted[sorted.length - 1]
      if (p85 > 0) {
        outlierBoost = Math.min(1.4, Math.max(1, maxW / p85))
      }
    }
  }

  return Number(Math.min(MAP_CONFIG.HEATMAP.INTENSITY_MAX, zoomIntensity * outlierBoost).toFixed(2))
}


  // Giảm nhẹ độ đậm Heatmap khi đã hiển thị Marker
 
export function opacityForZoom(zoom: number): number {
  return Math.floor(zoom) >= MAP_CONFIG.PLACE_MARKER_MIN_ZOOM ? 0.42 : 1
}

/**
 * Biến đổi trọng số bài viết theo hàm logarit tự nhiên ln(1 + count)
 * để điểm có số bài rất lớn (vd 200) không dìm mất các điểm vừa (vd 20–70).
 */
export function transformWeight(count: number): number {
  if (count <= 0) return 0
  return Math.log1p(count)
}

/**
 * Tính bách phân vị p (0..1) từ mảng số đã sắp xếp tăng dần
 */
export function quantile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0
  if (sortedValues.length === 1) return sortedValues[0]
  const clampedP = Math.min(1, Math.max(0, p))
  const idx = clampedP * (sortedValues.length - 1)
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  if (lo === hi) return sortedValues[lo]
  return sortedValues[lo] + (sortedValues[hi] - sortedValues[lo]) * (idx - lo)
}

/**
 * Chuyển đổi danh sách ô lục giác H3 thành danh sách điểm nhiệt HeatPoint.
 * Chú ý: cellToLatLng trả về [latitude, longitude], vị trí lưu thành GeoPoint chuẩn.
 */
export function cellsToHeatPoints(cells: DensityCell[]): HeatPoint[] {
  const points: HeatPoint[] = []

  for (const cell of cells) {
    if (!isValidCell(cell.h3Index)) {
      continue
    }

    try {
      const [lat, lng] = cellToLatLng(cell.h3Index)
      if (isNaN(lat) || isNaN(lng)) continue

      points.push({
        position: { latitude: lat, longitude: lng },
        weight: cell.count,
      })
    } catch {
      /* Bỏ qua nếu ô H3 không hợp lệ */
    }
  }

  return points
}

export function supportsHeatmap(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return true
  }

  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}


// Khởi tạo lớp HeatmapLayer của deck.gl cho chế độ hiển thị mật độ bài viết
export function buildHeatmapLayer(
  points: HeatPoint[],
  opts: HeatmapLayerOptions,
): HeatmapLayer<HeatPoint> {
  return new HeatmapLayer<HeatPoint>({
    id: opts.id ?? 'density-heatmap',
    data: points,
    getPosition: (p: HeatPoint) => [p.position.longitude, p.position.latitude],
    getWeight: (p: HeatPoint) => transformWeight(p.weight),
    aggregation: 'SUM',
    radiusPixels: opts.radiusPixels,
    intensity: opts.intensity ?? MAP_CONFIG.HEATMAP.INTENSITY,
    opacity: opts.opacity ?? 1,
    threshold: opts.threshold ?? MAP_CONFIG.HEATMAP.THRESHOLD,
    colorRange: (opts.colorRange ?? MAP_CONFIG.HEATMAP.COLOR_RANGE) as any,
    debounceTimeout: opts.debounceTimeout ?? MAP_CONFIG.HEATMAP.DEBOUNCE_MS,
    colorDomain: opts.colorDomain ?? null,
    weightsTextureSize: 2048,
    pickable: false,
    updateTriggers: {
      radiusPixels: [opts.radiusPixels],
      getWeight: [points],
    },
  })
}
