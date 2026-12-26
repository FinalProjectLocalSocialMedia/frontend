import { HtmlOverlayMarker } from '@/components/map/html-overlay-marker'
import type { GeoPoint } from '../lib/types'

export type UserLocationDotProps = {
  position: GeoPoint | null
}

export function UserLocationDot({ position }: UserLocationDotProps) {
  if (!position) return null

  return (
    <HtmlOverlayMarker
      position={{ lat: position.latitude, lng: position.longitude }}
      title="Vị trí của bạn"
      zIndex={1}
    >
      <div className="pointer-events-none relative flex items-center justify-center">
        {/* Outer pulsating wave */}
        <span className="absolute size-8 rounded-full bg-sky-400 opacity-60" />
        {/* Soft pulse glow */}
        <span className="absolute size-6 rounded-full bg-sky-500/30" />
        {/* Core solid blue GPS dot */}
        <span className="relative size-4 rounded-full border-2 border-white bg-sky-500 shadow-md ring-1 ring-sky-600/40" />
      </div>
    </HtmlOverlayMarker>
  )
}
