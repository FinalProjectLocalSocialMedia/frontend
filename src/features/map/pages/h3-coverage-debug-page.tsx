import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { cellToBoundary, cellToLatLng, getResolution, latLngToCell } from 'h3-js'
import { GoogleMapsProvider } from '@/components/map/google-maps-provider'
import { BaseMap } from '@/components/map/base-map'
import type { LatLngBounds, MapViewState } from '@/components/map/map-types'
import { apiClient } from '@/lib/api-client'

type H3CellRange = {
  cellId: number
  cellHex: string
  lo: number
  hi: number
  loHex: string
  hiHex: string
}

type DebugCoverageResponse = {
  res: number
  cellCount: number
  cells: string[]
  ranges: H3CellRange[]
}

type ApiTargetMode = 'gateway' | 'direct'

type CoverageAuditResult = {
  totalPoints: number
  coveredPoints: number
  missingPoints: Array<{ lat: number; lng: number; expectedCell: string; region: string }>
}

const DIRECT_LOCATION_SERVICE_URL = 'http://localhost:8083/api/v1/map/_debug/coverage'
const ZOOM_BAND_PRESETS = [
  { zoom: 9, expectedRes: 4 },
  { zoom: 12, expectedRes: 5 },
  { zoom: 14, expectedRes: 6 },
] as const

/**
 * Lấy mẫu dày trên 4 góc, 4 cạnh biên và lưới bên trong khung viewport
 * rồi đối chiếu với tập ô H3 backend trả về để kiểm tra xem có bị hở rìa hay không.
 */
function auditViewportCoverage(
  bounds: LatLngBounds,
  res: number,
  cells: string[],
): CoverageAuditResult {
  const cellSet = new Set(cells)
  const samples: Array<{ lat: number; lng: number; region: string }> = []

  const { north, south, east, west } = bounds
  const edgeSteps = 40
  const gridSteps = 10

  // 4 góc chính xác
  samples.push(
    { lat: north, lng: west, region: 'Góc Tây-Bắc' },
    { lat: north, lng: east, region: 'Góc Đông-Bắc' },
    { lat: south, lng: east, region: 'Góc Đông-Nam' },
    { lat: south, lng: west, region: 'Góc Tây-Nam' },
  )

  // 4 cạnh biên
  for (let i = 1; i < edgeSteps; i++) {
    const t = i / edgeSteps
    const lat = south + (north - south) * t
    const lng = west + (east - west) * t
    samples.push(
      { lat: north, lng, region: 'Cạnh Bắc' },
      { lat: south, lng, region: 'Cạnh Nam' },
      { lat, lng: west, region: 'Cạnh Tây' },
      { lat, lng: east, region: 'Cạnh Đông' },
    )
  }

  // Lưới điểm bên trong viewport
  for (let r = 1; r < gridSteps; r++) {
    const lat = south + ((north - south) * r) / gridSteps
    for (let c = 1; c < gridSteps; c++) {
      const lng = west + ((east - west) * c) / gridSteps
      samples.push({ lat, lng, region: 'Bên trong' })
    }
  }

  const missingPoints: CoverageAuditResult['missingPoints'] = []
  for (const pt of samples) {
    const expectedCell = latLngToCell(pt.lat, pt.lng, res)
    if (!cellSet.has(expectedCell)) {
      missingPoints.push({ ...pt, expectedCell })
    }
  }

  return {
    totalPoints: samples.length,
    coveredPoints: samples.length - missingPoints.length,
    missingPoints,
  }
}

export default function H3CoverageDebugPage() {
  const mapRef = useRef<google.maps.Map | null>(null)
  const polygonsRef = useRef<google.maps.Polygon[]>([])
  const viewportRectRef = useRef<google.maps.Rectangle | null>(null)
  const missingMarkersRef = useRef<google.maps.Circle[]>([])
  const abortControllerRef = useRef<AbortController | null>(null)

  const [apiMode, setApiMode] = useState<ApiTargetMode>('gateway')
  const [autoFetch, setAutoFetch] = useState(true)
  const [showViewportBox, setShowViewportBox] = useState(true)
  const [showCellFill, setShowCellFill] = useState(true)

  const [liveViewport, setLiveViewport] = useState<MapViewState | null>(null)
  const [testedViewport, setTestedViewport] = useState<MapViewState | null>(null)
  const [coverage, setCoverage] = useState<DebugCoverageResponse | null>(null)
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [selectedHex, setSelectedHex] = useState<string | null>(null)
  const [hoveredHex, setHoveredHex] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  const fetchCoverage = useCallback(
    async (viewport: MapViewState) => {
      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller

      const params = {
        north: viewport.bounds.north,
        south: viewport.bounds.south,
        east: viewport.bounds.east,
        west: viewport.bounds.west,
        zoom: Math.floor(viewport.zoom),
      }

      setIsLoading(true)
      setErrorMsg(null)
      const startedAt = performance.now()

      try {
        const res =
          apiMode === 'gateway'
            ? await apiClient.get<DebugCoverageResponse>('/map/_debug/coverage', {
                params,
                signal: controller.signal,
              })
            : await axios.get<DebugCoverageResponse>(DIRECT_LOCATION_SERVICE_URL, {
                params,
                signal: controller.signal,
              })

        setLatencyMs(Math.round(performance.now() - startedAt))
        setTestedViewport(viewport)
        setCoverage(res.data)
        setSelectedHex(null)
      } catch (err: unknown) {
        if (axios.isCancel(err)) return
        if (axios.isAxiosError(err)) {
          const status = err.response?.status
          const detail =
            (err.response?.data as { message?: string; error?: string } | undefined)?.message ||
            (err.response?.data as { error?: string } | undefined)?.error ||
            err.message
          setErrorMsg(
            status
              ? `HTTP ${status}: ${detail}`
              : `Không kết nối được backend (${detail}). Kiểm tra location-service (profile dev) hoặc API Gateway.`,
          )
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Lỗi không xác định khi gọi API')
        }
      } finally {
        setIsLoading(false)
      }
    },
    [apiMode],
  )

  const handleIdle = useCallback(
    (viewport: MapViewState) => {
      setLiveViewport(viewport)
      if (autoFetch) {
        void fetchCoverage(viewport)
      }
    },
    [autoFetch, fetchCoverage],
  )

  const auditResult = useMemo<CoverageAuditResult | null>(() => {
    if (!testedViewport || !coverage) return null
    return auditViewportCoverage(testedViewport.bounds, coverage.res, coverage.cells)
  }, [testedViewport, coverage])

  const rangeMap = useMemo(() => {
    const map = new Map<string, H3CellRange>()
    if (coverage?.ranges) {
      for (const r of coverage.ranges) {
        map.set(r.cellHex, r)
      }
    }
    return map
  }, [coverage])

  // Vẽ các ô H3, khung viewport và các điểm bị hở (nếu có) lên Google Maps
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    // Dọn layer cũ
    for (const poly of polygonsRef.current) poly.setMap(null)
    polygonsRef.current = []

    if (viewportRectRef.current) {
      viewportRectRef.current.setMap(null)
      viewportRectRef.current = null
    }

    for (const dot of missingMarkersRef.current) dot.setMap(null)
    missingMarkersRef.current = []

    // 1. Vẽ các ô H3 trả về từ backend
    if (coverage && coverage.cells.length > 0) {
      for (const hex of coverage.cells) {
        const boundary = cellToBoundary(hex) // [[lat, lng], ...]
        const path = boundary.map(([lat, lng]) => ({ lat, lng }))
        const isSelected = hex === selectedHex
        const isHovered = hex === hoveredHex

        const polygon = new google.maps.Polygon({
          paths: path,
          strokeColor: isSelected ? '#b91c1c' : isHovered ? '#1d4ed8' : '#2563eb',
          strokeOpacity: 0.9,
          strokeWeight: isSelected ? 2.6 : isHovered ? 2.2 : 1.5,
          fillColor: isSelected ? '#ef4444' : '#3b82f6',
          fillOpacity: showCellFill ? (isSelected ? 0.32 : isHovered ? 0.24 : 0.14) : 0,
          zIndex: isSelected ? 3 : isHovered ? 2 : 1,
          map,
        })

        polygon.addListener('mouseover', () => setHoveredHex(hex))
        polygon.addListener('mouseout', () => setHoveredHex((prev) => (prev === hex ? null : prev)))
        polygon.addListener('click', () => setSelectedHex(hex))

        polygonsRef.current.push(polygon)
      }
    }

    // 2. Vẽ khung chữ nhật viewport đã gửi lên backend
    if (testedViewport && showViewportBox) {
      viewportRectRef.current = new google.maps.Rectangle({
        bounds: {
          north: testedViewport.bounds.north,
          south: testedViewport.bounds.south,
          east: testedViewport.bounds.east,
          west: testedViewport.bounds.west,
        },
        strokeColor: '#dc2626',
        strokeOpacity: 1,
        strokeWeight: 3,
        fillColor: '#dc2626',
        fillOpacity: 0.03,
        clickable: false,
        zIndex: 10,
        map,
      })
    }

    // 3. Nếu phát hiện điểm biên/góc không nằm trong tập ô trả về, chấm đỏ trực tiếp lên bản đồ
    if (auditResult && auditResult.missingPoints.length > 0) {
      const spanLat = testedViewport
        ? Math.abs(testedViewport.bounds.north - testedViewport.bounds.south)
        : 0.05
      const dotRadiusM = Math.max(25, Math.min(2500, spanLat * 111_320 * 0.012))

      for (const pt of auditResult.missingPoints) {
        const dot = new google.maps.Circle({
          center: { lat: pt.lat, lng: pt.lng },
          radius: dotRadiusM,
          strokeColor: '#991b1b',
          strokeWeight: 2,
          fillColor: '#ef4444',
          fillOpacity: 0.95,
          clickable: false,
          zIndex: 20,
          map,
        })
        missingMarkersRef.current.push(dot)
      }
    }

    return () => {
      for (const poly of polygonsRef.current) poly.setMap(null)
      polygonsRef.current = []
      if (viewportRectRef.current) {
        viewportRectRef.current.setMap(null)
        viewportRectRef.current = null
      }
      for (const dot of missingMarkersRef.current) dot.setMap(null)
      missingMarkersRef.current = []
    }
  }, [coverage, testedViewport, showViewportBox, showCellFill, selectedHex, hoveredHex, auditResult])

  // Khóa snapshot hiện tại và zoom out 1 bậc để soi rõ toàn bộ 4 rìa & 4 góc
  const handleLockAndZoomOut = () => {
    const map = mapRef.current
    if (!map) return
    setAutoFetch(false)
    const currentZoom = map.getZoom()
    if (currentZoom !== undefined) {
      map.setZoom(Math.max(3, currentZoom - 1))
    }
  }

  const handleRefetchCurrent = () => {
    if (liveViewport) {
      void fetchCoverage(liveViewport)
    }
  }

  const handleJumpZoom = (targetZoom: number) => {
    const map = mapRef.current
    if (!map) return
    setAutoFetch(true)
    map.setZoom(targetZoom)
  }

  const handleCopyAllHexes = async () => {
    if (!coverage || coverage.cells.length === 0) return
    const text = coverage.cells.join('\n')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopiedAll(true)
    window.setTimeout(() => setCopiedAll(false), 1800)
  }

  const inspectedHex = hoveredHex ?? selectedHex
  const inspectedRange = inspectedHex ? rangeMap.get(inspectedHex) : undefined
  const inspectedCenter = useMemo(() => {
    if (!inspectedHex) return null
    try {
      const [lat, lng] = cellToLatLng(inspectedHex)
      return { lat, lng, res: getResolution(inspectedHex) }
    } catch {
      return null
    }
  }, [inspectedHex])

  return (
    <GoogleMapsProvider>
      <div className="relative h-screen w-screen overflow-hidden bg-slate-100">
        <BaseMap
          minZoom={3}
          maxZoom={19}
          zoom={13}
          className="h-full w-full"
          onMapReady={(map) => {
            mapRef.current = map
          }}
          onIdle={handleIdle}
        />

        {/* Bảng điều khiển Debug H3 Coverage */}
        <div className="absolute top-3 left-3 z-20 flex max-h-[calc(100vh-24px)] w-[370px] flex-col gap-3 overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-4 text-xs text-slate-800 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-sm font-bold text-slate-900">H3 Coverage Debugger</h1>
              <p className="text-[11px] text-slate-500">
                Kiểm tra <code>H3CoverageService.computeCoverage</code>
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
              Zoom: {liveViewport ? liveViewport.zoom.toFixed(1) : '-'}
            </span>
          </div>

          {/* Chọn nguồn API */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <div className="mb-1.5 font-semibold text-slate-700">Nguồn API</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setApiMode('gateway')}
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                  apiMode === 'gateway'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Gateway (/map/_debug)
              </button>
              <button
                type="button"
                onClick={() => setApiMode('direct')}
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                  apiMode === 'direct'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Direct (:8083)
              </button>
            </div>
          </div>

          {/* Nút thao tác chính để soi rìa */}
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleLockAndZoomOut}
                disabled={!testedViewport}
                className="rounded-lg bg-amber-500 px-3 py-2 font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Khóa khung &amp; Zoom out soi rìa
              </button>
              <button
                type="button"
                onClick={handleRefetchCurrent}
                disabled={!liveViewport || isLoading}
                className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? 'Đang gọi...' : 'Gọi lại theo Viewport'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
              <label className="flex cursor-pointer items-center gap-1.5 select-none">
                <input
                  type="checkbox"
                  checked={autoFetch}
                  onChange={(e) => setAutoFetch(e.target.checked)}
                  className="accent-blue-600"
                />
                <span>Tự động gọi khi di chuyển</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 select-none">
                <input
                  type="checkbox"
                  checked={showViewportBox}
                  onChange={(e) => setShowViewportBox(e.target.checked)}
                  className="accent-red-600"
                />
                <span>Khung đỏ viewport</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 select-none">
                <input
                  type="checkbox"
                  checked={showCellFill}
                  onChange={(e) => setShowCellFill(e.target.checked)}
                  className="accent-blue-600"
                />
                <span>Tô màu ô H3</span>
              </label>
            </div>
          </div>

          {/* Preset các mốc zoom band trong application.yml */}
          <div>
            <div className="mb-1.5 font-semibold text-slate-700">
              Nhảy nhanh theo Zoom Band (application.yml)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ZOOM_BAND_PRESETS.map((preset) => (
                <button
                  key={preset.zoom}
                  type="button"
                  onClick={() => handleJumpZoom(preset.zoom)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50"
                >
                  Z{preset.zoom} → R{preset.expectedRes}
                </button>
              ))}
            </div>
          </div>

          {/* Báo lỗi nếu có */}
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-700">
              <div className="font-semibold">Lỗi gọi API</div>
              <div className="mt-0.5 break-words">{errorMsg}</div>
            </div>
          )}

          {/* Kết quả kiểm tra phủ kín toán học */}
          {auditResult && (
            <div
              className={`rounded-lg border p-2.5 ${
                auditResult.missingPoints.length === 0
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-300 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>
                  {auditResult.missingPoints.length === 0
                    ? 'PASS: Phủ kín 100% viewport & rìa'
                    : `FAIL: Phát hiện hở ${auditResult.missingPoints.length} điểm!`}
                </span>
                <span>
                  {auditResult.coveredPoints}/{auditResult.totalPoints}
                </span>
              </div>
              {auditResult.missingPoints.length > 0 && (
                <div className="mt-1.5 space-y-1 text-[11px]">
                  <div>
                    Các chấm đỏ trên bản đồ đánh dấu điểm nằm ngoài tập ô trả về. Ví dụ:
                  </div>
                  {auditResult.missingPoints.slice(0, 3).map((pt, idx) => (
                    <div key={idx} className="font-mono text-[10px]">
                      • {pt.region} ({pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}) → thiếu ô{' '}
                      <strong>{pt.expectedCell}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Thông số phản hồi từ backend */}
          {coverage && testedViewport && (
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div>
                <div className="text-[10px] text-slate-500">Partition Res</div>
                <div className="text-base font-bold text-slate-900">R{coverage.res}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Số ô H3</div>
                <div className="text-base font-bold text-blue-700">{coverage.cellCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Latency</div>
                <div className="text-base font-bold text-slate-900">
                  {latencyMs !== null ? `${latencyMs}ms` : '-'}
                </div>
              </div>
              <div className="col-span-3 border-t border-slate-200 pt-2 text-left font-mono text-[10px] text-slate-600">
                <div>
                  Zoom gửi: <strong>{Math.floor(testedViewport.zoom)}</strong> (thực:{' '}
                  {testedViewport.zoom.toFixed(2)})
                </div>
                <div>
                  N: {testedViewport.bounds.north.toFixed(5)} | S:{' '}
                  {testedViewport.bounds.south.toFixed(5)}
                </div>
                <div>
                  E: {testedViewport.bounds.east.toFixed(5)} | W:{' '}
                  {testedViewport.bounds.west.toFixed(5)}
                </div>
              </div>
            </div>
          )}

          {/* Chi tiết ô H3 đang hover/click */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <div className="mb-1 font-semibold text-slate-700">
              Chi tiết ô H3 (hover hoặc click vào ô)
            </div>
            {inspectedHex ? (
              <div className="space-y-1 font-mono text-[11px] text-slate-700">
                <div>
                  Hex: <strong className="text-slate-900">{inspectedHex}</strong>
                </div>
                {inspectedCenter && (
                  <div>
                    Res: {inspectedCenter.res} | Tâm: {inspectedCenter.lat.toFixed(5)},{' '}
                    {inspectedCenter.lng.toFixed(5)}
                  </div>
                )}
                {inspectedRange && (
                  <>
                    <div>cellId: {inspectedRange.cellId}</div>
                    <div>
                      res12 loHex: <span className="text-blue-700">{inspectedRange.loHex}</span>
                    </div>
                    <div>
                      res12 hiHex: <span className="text-blue-700">{inspectedRange.hiHex}</span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-slate-500">
                Di chuột hoặc click vào một ô lục giác màu xanh để xem mã H3 và khoảng res 12 [lo,
                hi].
              </div>
            )}
          </div>

          <div className="text-[10px] leading-relaxed text-slate-500">
            <strong>Chú thích:</strong> Khung viền <span className="font-semibold text-red-600">đỏ</span> là
            chính xác viewport đã gửi lên API. Các lục giác{' '}
            <span className="font-semibold text-blue-600">xanh</span> là danh sách ô H3 backend trả về.
          </div>

          {/* Danh sách toàn bộ mã hex ô H3 trong viewport + nút copy nhanh */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-700">
                Mã hex các ô H3 ({coverage?.cells.length ?? 0})
              </span>
              <button
                type="button"
                onClick={() => void handleCopyAllHexes()}
                disabled={!coverage || coverage.cells.length === 0}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  copiedAll
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                {copiedAll ? 'Đã copy!' : 'Copy tất cả'}
              </button>
            </div>
            {coverage && coverage.cells.length > 0 ? (
              <div className="max-h-40 overflow-y-auto rounded border border-slate-200 bg-white p-1.5 font-mono text-[11px] text-slate-700">
                <div className="flex flex-wrap gap-1">
                  {coverage.cells.map((hex) => {
                    const isActive = hex === selectedHex || hex === hoveredHex
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setSelectedHex((prev) => (prev === hex ? null : hex))}
                        onMouseEnter={() => setHoveredHex(hex)}
                        onMouseLeave={() => setHoveredHex((prev) => (prev === hex ? null : prev))}
                        className={`rounded px-1.5 py-0.5 text-left transition ${
                          isActive
                            ? 'bg-amber-100 font-semibold text-amber-900 ring-1 ring-amber-400'
                            : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        {hex}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500">Chưa có danh sách ô H3 nào.</div>
            )}
          </div>
        </div>
      </div>
    </GoogleMapsProvider>
  )
}
