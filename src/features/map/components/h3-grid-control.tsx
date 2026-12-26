import { Hexagon, Layers, Radar, X } from 'lucide-react'
import type { RadiusKm } from '../lib/types'
import type { H3GridDemoMode, H3GridStats } from './h3-grid-overlay'

export type H3GridControlProps = {
  mode: H3GridDemoMode
  onModeChange: (mode: H3GridDemoMode) => void
  resolution: number
  onResolutionChange: (res: number) => void
  compact: boolean
  onCompactChange: (compact: boolean) => void
  radiusKm: RadiusKm
  stats: H3GridStats | null
  onClose: () => void
}

const VIEWPORT_RESOLUTIONS = [4, 5, 6, 7, 8, 9] as const
const KRING_RESOLUTIONS = [6, 7, 8, 9, 10] as const

function formatEdge(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`
}

/**
 * Bảng điều khiển gọn để minh hoạ lưới lục giác Uber H3 ngay trên Explore Map:
 * - Chế độ "Phủ Viewport": chọn Res (4..9) phủ khung nhìn hiện tại
 * - Chế độ "k-Ring": chọn Res (6..10) vẽ k-ring phủ kín bán kính đang chọn (1/3/5/10 km),
 *   kèm tuỳ chọn xem các ô sau khi nén (compactCells)
 */
export function H3GridControl({
  mode,
  onModeChange,
  resolution,
  onResolutionChange,
  compact,
  onCompactChange,
  radiusKm,
  stats,
  onClose,
}: H3GridControlProps) {
  const resOptions = mode === 'VIEWPORT' ? VIEWPORT_RESOLUTIONS : KRING_RESOLUTIONS

  const handleSwitchMode = (nextMode: H3GridDemoMode) => {
    onModeChange(nextMode)
    const nextOptions: readonly number[] =
      nextMode === 'VIEWPORT' ? VIEWPORT_RESOLUTIONS : KRING_RESOLUTIONS
    if (!nextOptions.includes(resolution)) {
      onResolutionChange(nextMode === 'VIEWPORT' ? 6 : 8)
    }
  }

  return (
    <div className="pointer-events-auto w-[280px] rounded-2xl border border-border/80 bg-background/95 p-3 shadow-lg backdrop-blur-md text-xs text-foreground">
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <Hexagon className="size-4 text-primary" />
          <span>Minh hoạ lưới H3</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng lưới H3"
          className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* Mode tabs */}
      <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
        <button
          type="button"
          onClick={() => handleSwitchMode('VIEWPORT')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            mode === 'VIEWPORT'
              ? 'bg-background text-primary shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Layers className="size-3" />
          <span>Phủ Viewport</span>
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode('KRING')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            mode === 'KRING'
              ? 'bg-background text-orange-600 shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Radar className="size-3" />
          <span>k-Ring ({radiusKm} km)</span>
        </button>
      </div>

      {/* Resolution selector */}
      <div className="mb-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-medium text-muted-foreground">Độ phân giải (Res)</span>
          {stats && (
            <span className="font-semibold text-foreground">
              Cạnh ~{formatEdge(stats.edgeM)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {resOptions.map((res) => (
            <button
              key={res}
              type="button"
              onClick={() => onResolutionChange(res)}
              className={`flex-1 rounded-lg border py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                resolution === res
                  ? mode === 'KRING'
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-primary bg-primary text-primary-foreground'
                  : 'border-border/80 bg-card text-foreground hover:bg-muted'
              }`}
            >
              {res}
            </button>
          ))}
        </div>
      </div>

      {/* Compact toggle cho chế độ k-Ring */}
      {mode === 'KRING' && (
        <label className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/40 px-2.5 py-1.5 text-[11px] cursor-pointer select-none">
          <span className="font-medium text-foreground">Hiển thị ô sau compact</span>
          <input
            type="checkbox"
            checked={compact}
            onChange={(e) => onCompactChange(e.target.checked)}
            className="accent-violet-600 cursor-pointer"
          />
        </label>
      )}

      {/* Warning hoặc Stats */}
      {stats?.warning ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900">
          {stats.warning}
        </div>
      ) : stats ? (
        <div className="rounded-lg border border-border/60 bg-muted/40 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {mode === 'VIEWPORT' ? (
            <div>
              Đang vẽ:{' '}
              <strong className="text-foreground">
                {stats.renderedCount.toLocaleString()} ô H3
              </strong>{' '}
              (Res {stats.resolution})
            </div>
          ) : (
            <>
              <div>
                Phủ kín <strong className="text-foreground">{radiusKm} km</strong> (+1 cạnh bù):{' '}
                <strong className="text-orange-600">k = {stats.k}</strong>
              </div>
              <div>
                Số ô:{' '}
                <strong className="text-foreground">
                  {stats.rawCount?.toLocaleString()} ô
                </strong>
                {typeof stats.compactedCount === 'number' && (
                  <>
                    {' → '}
                    <strong className="text-violet-600">
                      {stats.compactedCount.toLocaleString()} ô
                    </strong>{' '}
                    (compact)
                  </>
                )}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
