import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { MinusIcon, PlusIcon } from '@/shared/icons'
import { cn } from '@/shared/lib/cn'
import { MAX_SCALE, MIN_SCALE, panBy, zoomAt, type ZoomView } from '@/shared/lib/zoom'
import { IconButton } from './IconButton'

const BUTTON_STEP = 1.6
const WHEEL_SPEED = 0.0015
const DOUBLE_TAP_MS = 300
const DOUBLE_TAP_SCALE = 2.5
// Movement (px) from which a touch/click is a drag, not a tap.
const DRAG_THRESHOLD = 6

type Point = { x: number; y: number }

type Grab = {
  // Called when a finger/mouse goes down; return true to take over the gesture (e.g. to drag something
  // instead of panning the photo). Client coordinates.
  onGrab: (point: Point) => boolean
  // Called while the grabbed pointer moves past the drag threshold.
  onMove: (point: Point) => void
  onEnd: () => void
}

type ZoomPanProps = {
  children: ReactNode
  className?: string
  grab?: Grab
  // The +, - and reset buttons. Off where the caller supplies its own controls.
  zoomButtons?: boolean
  // Extra controls drawn over the photo, top right.
  controls?: ReactNode
  // Double tap (or double click) toggles the zoom. Off where quick repeated taps do something else.
  doubleTapZoom?: boolean
  // Highest zoom; the hold map editor needs more to reach small foot chips.
  maxScale?: number
}

// Zoom and pan for whatever it wraps (the wall photo): pinch, drag, wheel / trackpad, double tap and
// +/- buttons. It uses one CSS transform, so zooming costs nothing extra. A drag never counts as a click
// on the children (so panning in the editor doesn't place holds).
export function ZoomPan({
  children,
  className,
  grab,
  zoomButtons = true,
  controls,
  doubleTapZoom = true,
  maxScale = MAX_SCALE,
}: ZoomPanProps) {
  const { t, i18n } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<ZoomView>({ scale: 1, x: 0, y: 0 })
  const [gesturing, setGesturing] = useState(false)

  const pointers = useRef(new Map<number, Point>())
  // Where each pointer went down, to tell a tap from a drag.
  const downAt = useRef(new Map<number, Point>())
  const lastPinch = useRef<{ distance: number; center: Point } | null>(null)
  const dragged = useRef(false)
  const swallowClick = useRef(false)
  const lastTap = useRef<{ time: number; point: Point } | null>(null)
  const grabActive = useRef(false)
  // Always the latest callbacks.
  const grabRef = useRef(grab)
  useEffect(() => {
    grabRef.current = grab
  })

  const endGrab = () => {
    if (!grabActive.current) return
    grabActive.current = false
    grabRef.current?.onEnd()
  }

  const size = () => {
    const rect = containerRef.current?.getBoundingClientRect()
    return {
      width: rect?.width ?? 0,
      height: rect?.height ?? 0,
      left: rect?.left ?? 0,
      top: rect?.top ?? 0,
    }
  }

  // Wheel / trackpad pinch (ctrl+wheel): needs a non-passive native listener to stop the page scrolling.
  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const factor = Math.exp(-event.deltaY * WHEEL_SPEED)
      setView((current) =>
        zoomAt(
          current,
          current.scale * factor,
          event.clientX - rect.left,
          event.clientY - rect.top,
          rect.width,
          rect.height,
          maxScale,
        ),
      )
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [maxScale])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    downAt.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    setGesturing(true)
    if (pointers.current.size === 1) {
      dragged.current = false
      grabActive.current = grabRef.current?.onGrab({ x: event.clientX, y: event.clientY }) ?? false
    }
    if (pointers.current.size === 2) {
      endGrab()
      dragged.current = true
      lastPinch.current = pinchState(pointers.current)
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    // A mouse released outside the photo still ends the drag. Only once dragging: a capture on tap
    // would send the click to this div instead of the photo.
    if (dragged.current) event.currentTarget.setPointerCapture(event.pointerId)
    const next = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, next)
    const { width, height, left, top } = size()

    if (grabActive.current) {
      const start = downAt.current.get(event.pointerId) ?? previous
      if (Math.hypot(next.x - start.x, next.y - start.y) > DRAG_THRESHOLD) dragged.current = true
      if (dragged.current) grabRef.current?.onMove(next)
      return
    }

    if (pointers.current.size >= 2) {
      const pinch = pinchState(pointers.current)
      const before = lastPinch.current
      lastPinch.current = pinch
      if (!before || before.distance === 0) return
      setView((current) => {
        const zoomed = zoomAt(
          current,
          current.scale * (pinch.distance / before.distance),
          before.center.x - left,
          before.center.y - top,
          width,
          height,
          maxScale,
        )
        return panBy(
          zoomed,
          pinch.center.x - before.center.x,
          pinch.center.y - before.center.y,
          width,
          height,
          maxScale,
        )
      })
      return
    }

    if (Math.hypot(next.x - previous.x, next.y - previous.y) === 0) return
    const start = downAt.current.get(event.pointerId) ?? previous
    if (Math.hypot(next.x - start.x, next.y - start.y) > DRAG_THRESHOLD) {
      dragged.current = true
    }
    setView((current) =>
      panBy(current, next.x - previous.x, next.y - previous.y, width, height, maxScale),
    )
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const down = pointers.current.get(event.pointerId)
    pointers.current.delete(event.pointerId)
    downAt.current.delete(event.pointerId)
    lastPinch.current = null
    if (pointers.current.size === 0) setGesturing(false)
    if (!down) return
    endGrab()

    if (dragged.current) {
      // The click that follows a drag or pinch must not reach the children.
      swallowClick.current = true
      setTimeout(() => (swallowClick.current = false), 0)
      return
    }
    if (!doubleTapZoom) return
    const now = performance.now()
    const point = { x: event.clientX, y: event.clientY }
    const previousTap = lastTap.current
    if (
      previousTap &&
      now - previousTap.time < DOUBLE_TAP_MS &&
      Math.hypot(point.x - previousTap.point.x, point.y - previousTap.point.y) < 30
    ) {
      lastTap.current = null
      const { width, height, left, top } = size()
      setView((current) =>
        zoomAt(
          current,
          current.scale > MIN_SCALE ? MIN_SCALE : DOUBLE_TAP_SCALE,
          point.x - left,
          point.y - top,
          width,
          height,
          maxScale,
        ),
      )
    } else {
      lastTap.current = { time: now, point }
    }
  }

  const onPointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    endGrab()
    pointers.current.delete(event.pointerId)
    downAt.current.delete(event.pointerId)
    lastPinch.current = null
    if (pointers.current.size === 0) setGesturing(false)
  }

  // Buttons zoom around the centre of the container.
  const zoomBy = (factor: number) => {
    const { width, height } = size()
    setView((current) =>
      zoomAt(current, current.scale * factor, width / 2, height / 2, width, height, maxScale),
    )
  }
  const reset = () => setView({ scale: 1, x: 0, y: 0 })
  const level = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(
    view.scale,
  )

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClickCapture={(event) => {
        if (swallowClick.current) {
          event.stopPropagation()
          event.preventDefault()
        }
      }}
      className={cn('relative size-full touch-none overflow-hidden select-none', className)}
    >
      <div
        className={cn(
          'size-full origin-top-left',
          !gesturing && 'transition-transform duration-150 ease-out motion-reduce:transition-none',
        )}
        // --zoom lets children keep line widths constant on screen.
        style={
          {
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            '--zoom': view.scale,
          } as CSSProperties
        }
      >
        {children}
      </div>
      <div
        onPointerDown={(event) => event.stopPropagation()}
        className="absolute top-3.5 right-3.5 flex flex-col gap-1"
      >
        {zoomButtons ? (
          <>
            <IconButton
              label={t('zoom.in')}
              onClick={() => zoomBy(BUTTON_STEP)}
              disabled={view.scale >= maxScale}
              className="bg-ground disabled:opacity-50"
            >
              <PlusIcon className="size-6" />
            </IconButton>
            <IconButton
              label={t('zoom.out')}
              onClick={() => zoomBy(1 / BUTTON_STEP)}
              disabled={view.scale <= MIN_SCALE}
              className="bg-ground disabled:opacity-50"
            >
              <MinusIcon className="size-6" />
            </IconButton>
            {view.scale > MIN_SCALE ? (
              <IconButton
                label={t('zoom.reset', { level })}
                onClick={reset}
                className="bg-ground font-cond text-sm font-bold"
              >
                {level}×
              </IconButton>
            ) : null}
          </>
        ) : null}
        {controls}
      </div>
    </div>
  )
}

function pinchState(pointers: Map<number, Point>): { distance: number; center: Point } {
  const [a, b] = [...pointers.values()]
  if (!a || !b) return { distance: 0, center: { x: 0, y: 0 } }
  return {
    distance: Math.hypot(a.x - b.x, a.y - b.y),
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  }
}
