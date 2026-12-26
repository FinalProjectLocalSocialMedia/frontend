import { useEffect, useMemo } from 'react'
import { H3HexagonLayer } from '@deck.gl/geo-layers'
import {
  cellToBoundary,
  compactCells,
  getHexagonAreaAvg,
  getHexagonEdgeLengthAvg,
  getResolution,
  greatCircleDistance,
  gridDisk,
  latLngToCell,
  polygonToCells,
  UNITS,
} from 'h3-js'
import { useDeckLayers } from '@/components/map/deck-overlay'
import type { GeoPoint, MapViewState, RadiusKm } from '../lib/types'

export type H3GridDemoMode = 'VIEWPORT' | 'KRING'

export type H3GridStats = {
  mode: H3GridDemoMode
  resolution: number
  edgeM: number
  renderedCount: number
  k?: number
  rawCount?: number
  compactedCount?: number
  warning?: string | null
}

export type H3GridOverlayProps = {
  enabled: boolean
  mode: H3GridDemoMode
  resolution: number
  compact: boolean
  viewport: MapViewState | null
  center: GeoPoint
  radiusKm: RadiusKm
  onStatsChange?: (stats: H3GridStats | null) => void
}

type HexCellDatum = {
  h3Index: string
  isCenter: boolean
  cellRes: number
}

const EARTH_RADIUS_KM = 6371.0088
const MAX_VIEWPORT_CELLS = 2500
const MAX_KRING_K = 25

function estimateViewportAreaKm2(bounds: MapViewState['bounds']): number {
  const lat1 = (bounds.south * Math.PI) / 180
  const lat2 = (bounds.north * Math.PI) / 180
  let lngDiff = bounds.east - bounds.west
  if (lngDiff < 0) lngDiff += 360
  const lngRad = (lngDiff * Math.PI) / 180
  return EARTH_RADIUS_KM * EARTH_RADIUS_KM * lngRad * Math.abs(Math.sin(lat2) - Math.sin(lat1))
}

/**
 * Lớp minh hoạ lưới lục giác Uber H3 trên Explore Map bằng deck.gl H3HexagonLayer (WebGL).
 * Hỗ trợ 2 chế độ:
 * - VIEWPORT: Vẽ các ô H3 ở độ phân giải đang chọn phủ kín khung nhìn hiện tại.
 * - KRING: Tự tính k-ring tối thiểu (cộng bù 1 cạnh giống H3Utils.getChildRangesForRadius)
 *   phủ kín vòng bán kính (1, 3, 5, 10 km) quanh tâm khu vực, hỗ trợ bật/tắt hiển thị sau compactCells.
 */
export function H3GridOverlay({
  enabled,
  mode,
  resolution,
  compact,
  viewport,
  center,
  radiusKm,
  onStatsChange,
}: H3GridOverlayProps) {
  const computed = useMemo<{
    cells: HexCellDatum[]
    stats: H3GridStats
  } | null>(() => {
    if (!enabled) return null

    if (mode === 'VIEWPORT') {
      if (!viewport) {
        return {
          cells: [],
          stats: {
            mode,
            resolution,
            edgeM: getHexagonEdgeLengthAvg(resolution, UNITS.m),
            renderedCount: 0,
            warning: null,
          },
        }
      }

      const { bounds } = viewport
      const areaKm2 = estimateViewportAreaKm2(bounds)
      const avgCellAreaKm2 = getHexagonAreaAvg(resolution, UNITS.km2)
      const estimated = Math.ceil(areaKm2 / avgCellAreaKm2)

      // Đo cạnh thực tế tại tâm viewport để hiển thị chính xác theo vĩ độ
      const centerCell = latLngToCell(viewport.center.latitude, viewport.center.longitude, resolution)
      const boundary = cellToBoundary(centerCell)
      const realEdgeM = greatCircleDistance(boundary[0], boundary[1], UNITS.m)

      if (estimated > MAX_VIEWPORT_CELLS) {
        return {
          cells: [],
          stats: {
            mode,
            resolution,
            edgeM: realEdgeM,
            renderedCount: 0,
            warning: `Ước tính ~${estimated.toLocaleString()} ô (vượt ngưỡng ${MAX_VIEWPORT_CELLS.toLocaleString()}). Hãy giảm Res hoặc zoom gần hơn.`,
          },
        }
      }

      const latPad = (bounds.north - bounds.south) * 0.08
      const lngPad = (bounds.east - bounds.west) * 0.08
      const north = Math.min(85, bounds.north + latPad)
      const south = Math.max(-85, bounds.south - latPad)
      const east = bounds.east + lngPad
      const west = bounds.west - lngPad

      const polygon: [number, number][] = [
        [north, west],
        [north, east],
        [south, east],
        [south, west],
        [north, west],
      ]

      const rawCells = polygonToCells(polygon, resolution)
      if (rawCells.length > MAX_VIEWPORT_CELLS) {
        return {
          cells: [],
          stats: {
            mode,
            resolution,
            edgeM: realEdgeM,
            renderedCount: 0,
            warning: `Số ô thực tế là ${rawCells.length.toLocaleString()} (vượt ${MAX_VIEWPORT_CELLS.toLocaleString()}). Hãy giảm Res hoặc zoom gần hơn.`,
          },
        }
      }

      return {
        cells: rawCells.map((h3Index) => ({
          h3Index,
          isCenter: false,
          cellRes: resolution,
        })),
        stats: {
          mode,
          resolution,
          edgeM: realEdgeM,
          renderedCount: rawCells.length,
          warning: null,
        },
      }
    }

    // Mode === 'KRING': tính k-ring phủ kín bán kính radiusKm quanh center (khớp H3Utils.java)
    const centerCell = latLngToCell(center.latitude, center.longitude, resolution)
    const boundary = cellToBoundary(centerCell)
    const realEdgeM = greatCircleDistance(boundary[0], boundary[1], UNITS.m)

    const radiusM = radiusKm * 1000
    const effectiveRadiusM = radiusM + realEdgeM
    const inradius = realEdgeM * (Math.sqrt(3) / 2)

    const k =
      effectiveRadiusM <= inradius
        ? 0
        : Math.max(1, Math.ceil((effectiveRadiusM / realEdgeM - 0.5) / 1.5))

    if (k > MAX_KRING_K) {
      return {
        cells: [],
        stats: {
          mode,
          resolution,
          edgeM: realEdgeM,
          k,
          rawCount: 1 + 3 * k * (k + 1),
          renderedCount: 0,
          warning: `k = ${k} (${(1 + 3 * k * (k + 1)).toLocaleString()} ô) quá lớn cho Res ${resolution}. Hãy giảm Res hoặc chọn bán kính nhỏ hơn.`,
        },
      }
    }

    const rawCells = gridDisk(centerCell, k)
    const compacted = compactCells(rawCells)
    const activeCells = compact ? compacted : rawCells

    return {
      cells: activeCells.map((h3Index) => ({
        h3Index,
        isCenter: !compact && h3Index === centerCell,
        cellRes: getResolution(h3Index),
      })),
      stats: {
        mode,
        resolution,
        edgeM: realEdgeM,
        k,
        rawCount: rawCells.length,
        compactedCount: compacted.length,
        renderedCount: activeCells.length,
        warning: null,
      },
    }
  }, [enabled, mode, resolution, compact, viewport, center.latitude, center.longitude, radiusKm])

  useEffect(() => {
    onStatsChange?.(computed ? computed.stats : null)
  }, [computed, onStatsChange])

  const deckLayer = useMemo(() => {
    if (!enabled || !computed || computed.cells.length === 0) {
      return null
    }

    return new H3HexagonLayer<HexCellDatum>({
      id: `h3-demo-grid-${mode}-${resolution}-${compact ? 'compact' : 'raw'}`,
      data: computed.cells,
      pickable: false,
      filled: true,
      stroked: true,
      extruded: false,
      highPrecision: true,
      lineWidthUnits: 'pixels',
      getLineWidth: (d) => (d.isCenter ? 2.5 : compact && d.cellRes < resolution ? 2.2 : 1.3),
      getHexagon: (d) => d.h3Index,
      getFillColor: (d) => {
        if (mode === 'VIEWPORT') {
          return [37, 99, 235, 24]
        }
        if (d.isCenter) {
          return [220, 38, 38, 75]
        }
        if (compact && d.cellRes < resolution) {
          // Ô cha sau khi compact: màu tím dịu để phân biệt rõ với các ô biên chưa nén
          return [124, 58, 237, 45]
        }
        return [249, 115, 22, 34]
      },
      getLineColor: (d) => {
        if (mode === 'VIEWPORT') {
          return [37, 99, 235, 195]
        }
        if (d.isCenter) {
          return [185, 28, 28, 235]
        }
        if (compact && d.cellRes < resolution) {
          return [109, 40, 217, 220]
        }
        return [234, 88, 12, 200]
      },
      updateTriggers: {
        getFillColor: [mode, resolution, compact],
        getLineColor: [mode, resolution, compact],
        getLineWidth: [mode, resolution, compact],
      },
    })
  }, [enabled, computed, mode, resolution, compact])

  useDeckLayers('h3-demo-grid', deckLayer ? [deckLayer] : [])

  return null
}
