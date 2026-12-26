import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMap } from '@vis.gl/react-google-maps'

export type HtmlOverlayMarkerProps = {
  position: { lat: number; lng: number }
  zIndex?: number
  title?: string
  anchor?: 'center' | 'bottom'
  onClick?: () => void
  children?: ReactNode
}


export function HtmlOverlayMarker({
  position,
  zIndex = 1,
  title,
  anchor = 'center',
  onClick,
  children,
}: HtmlOverlayMarkerProps) {
  const map = useMap()
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const overlayRef = useRef<google.maps.OverlayView | null>(null)
  const posRef = useRef(position)
  const zIndexRef = useRef(zIndex)
  const anchorRef = useRef(anchor)

  posRef.current = position
  zIndexRef.current = zIndex
  anchorRef.current = anchor

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.OverlayView) {
      return
    }

    const div = document.createElement('div')
    div.style.position = 'absolute'
    div.style.transform =
      anchorRef.current === 'bottom' ? 'translate(-50%, -100%)' : 'translate(-50%, -50%)'
    div.style.zIndex = String(zIndexRef.current)
    div.style.willChange = 'left, top'

    class ReactHtmlOverlay extends google.maps.OverlayView {
      onAdd() {
        const panes = this.getPanes()
        panes?.overlayMouseTarget.appendChild(div)
        setContainer(div)
      }

      draw() {
        const projection = this.getProjection()
        if (!projection) return
        const pt = projection.fromLatLngToDivPixel(
          new google.maps.LatLng(posRef.current.lat, posRef.current.lng),
        )
        if (!pt) return
        div.style.left = `${pt.x}px`
        div.style.top = `${pt.y}px`
      }

      onRemove() {
        setContainer(null)
        div.remove()
      }
    }

    const overlay = new ReactHtmlOverlay()
    overlay.setMap(map)
    overlayRef.current = overlay

    return () => {
      overlay.setMap(null)
      overlayRef.current = null
    }
  }, [map])

  // Cập nhật lại vị trí / zIndex / anchor khi props thay đổi mà không tạo lại OverlayView
  useEffect(() => {
    if (container) {
      container.style.zIndex = String(zIndex)
      container.style.transform =
        anchor === 'bottom' ? 'translate(-50%, -100%)' : 'translate(-50%, -50%)'
    }
    overlayRef.current?.draw()
  }, [position.lat, position.lng, zIndex, anchor, container])

  if (!container) return null

  const content = children ?? (
    <svg
      width="28"
      height="36"
      viewBox="0 0 28 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-md"
      aria-label={title ?? 'Vị trí đã chọn'}
    >
      <path
        d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0Z"
        fill="#EA4335"
      />
      <circle cx="14" cy="14" r="5.5" fill="#B31412" />
    </svg>
  )

  return createPortal(
    <div
      title={title}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onMouseDown={(e) => {
        if (onClick) e.stopPropagation()
      }}
    >
      {content}
    </div>,
    container,
  )
}
