import { useRef, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { WallHoldDtoSourceEnum } from '@api'
import { useWallImage } from '@/api/queries/useWallImage'
import { useWallImageData, useWallImageOriginal } from '@/api/queries/useWallImageBlob'
import { TrashIcon } from '@/shared/icons'
import {
  area,
  centroid,
  pointInPolygon,
  toPath,
  translate,
  type Polygon,
} from '@/shared/lib/polygon'
import { BlobImage } from '@/shared/ui/BlobImage'
import { IconButton } from '@/shared/ui/IconButton'
import { Spinner } from '@/shared/ui/Spinner'
import { ZoomPan } from '@/shared/ui/ZoomPan'
import { MIN_POINTS, type MapHold } from '../useHoldMapEditor'

type Point = { x: number; y: number }
type Editor = ReturnType<typeof import('../useHoldMapEditor').useHoldMapEditor>

// Handles are drawn small and see-through, so the hold stays visible, but are grabbed from this distance
// (px), the 44px touch target.
const HIT_PX = 22
const MAX_SCALE = 8

// index: the corner being dragged, or null to move the whole hold, as it was (`polygon`) when grabbed at
// `from` (photo ratios).
type Drag = { key: number; index: number | null; from: Point; polygon: Polygon; started: boolean }

// Line width that stays the same on screen at every zoom: non-scaling-stroke doesn't undo ZoomPan's CSS scale.
const px = (width: number) => `calc(${width}px / var(--zoom))`

type HoldMapCanvasProps = {
  wallImageId: number
  label: string
  editor: Editor
}

// The wall photo with every outline. Drawing: each tap adds a vertex; tapping the first vertex closes the
// outline. Otherwise: tap inside an outline to select it, drag inside it to move it, drag its vertices, tap
// an edge's midpoint handle to add a vertex.
export function HoldMapCanvas({ wallImageId, label, editor }: HoldMapCanvasProps) {
  const { t } = useTranslation('holdMap')
  // Walls with a full-resolution photo are mapped on it (its size is in the detail); the rest, and any
  // failure, on the display copy.
  const detail = useWallImage(wallImageId)
  const { hasOriginal, widthPx, heightPx } = detail.data ?? {}
  const full = hasOriginal === true && widthPx !== undefined && heightPx !== undefined
  // null: no download progress known (the spinner shows).
  const [percent, setPercent] = useState<number | null>(null)
  const original = useWallImageOriginal(wallImageId, { enabled: full, onProgress: setPercent })
  const display = useWallImageData(
    wallImageId,
    !detail.isPending && (!full || original.isError || original.data === null),
  )
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const [selectedKey, setSelectedKey] = useState<number | null>(null)
  const { holds, drawing } = editor

  const image = original.data
    ? { blob: original.data, width: widthPx ?? 0, height: heightPx ?? 0 }
    : display.data
  if (!image) {
    return (
      <div className="grid size-full place-items-center text-white">
        {percent === null || display.isFetching ? (
          <Spinner />
        ) : (
          <div className="grid w-2/3 justify-items-center gap-2">
            <progress
              max={100}
              value={percent}
              aria-label={t('loadingPhoto')}
              className="h-2 w-full appearance-none bg-white/20 [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:bg-accent"
            />
            <span aria-hidden="true" className="font-cond text-sm font-semibold">
              {t('loadingPercent', { percent })}
            </span>
          </div>
        )}
      </div>
    )
  }
  const { blob, width, height } = image
  const selected = drawing ? undefined : holds.find((hold) => hold.key === selectedKey)

  const matrix = () => svgRef.current?.getScreenCTM() ?? null
  // Screen position → position on the photo (ratios); may fall outside 0..1.
  const toPhoto = (clientX: number, clientY: number): Point | null => {
    const m = matrix()
    if (!m) return null
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse())
    return { x: p.x / width, y: p.y / height }
  }
  // Distance on screen (px) between a point of the photo (ratios) and a client position.
  const screenDistance = (photo: number[], clientX: number, clientY: number): number => {
    const m = matrix()
    if (!m) return Infinity
    const p = new DOMPoint((photo[0] ?? 0) * width, (photo[1] ?? 0) * height).matrixTransform(m)
    return Math.hypot(p.x - clientX, p.y - clientY)
  }
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

  const nearestVertex = (hold: MapHold, clientX: number, clientY: number) => {
    let best = -1
    let bestDistance = HIT_PX
    hold.polygon.forEach((p, i) => {
      const d = screenDistance(p, clientX, clientY)
      if (d < bestDistance) {
        best = i
        bestDistance = d
      }
    })
    return best
  }

  const edgeMidpoint = (hold: MapHold, i: number): [number, number] => {
    const a = hold.polygon[i] ?? [0, 0]
    const b = hold.polygon[(i + 1) % hold.polygon.length] ?? [0, 0]
    return [((a[0] ?? 0) + (b[0] ?? 0)) / 2, ((a[1] ?? 0) + (b[1] ?? 0)) / 2]
  }

  // The smallest outline under a point, so small holds drawn on big ones stay selectable.
  const smallestAt = (point: Point) =>
    holds
      .filter((hold) => pointInPolygon(point, hold.polygon))
      .sort((a, b) => area(a.polygon) - area(b.polygon))[0]
  // True when the point is inside another hold smaller than the selected one: that hold wins over the
  // selected hold's handles.
  const insideSmaller = (point: Point | null) => {
    const inner = point && smallestAt(point)
    return Boolean(
      inner &&
      selected &&
      inner.key !== selected.key &&
      area(inner.polygon) < area(selected.polygon),
    )
  }

  // Near a corner drags it; elsewhere inside the selected outline moves the hold. Only the selected hold
  // moves, so panning a wall full of holds doesn't shift them.
  const grab = ({ x, y }: Point) => {
    const point = toPhoto(x, y)
    if (!selected || !point || insideSmaller(point)) return false
    const index = nearestVertex(selected, x, y)
    const inside = pointInPolygon(point, selected.polygon)
    const c = centroid(selected.polygon)
    // On small holds the corners' touch areas cover it all: closer to the centre than to the corner moves it.
    const corner =
      index >= 0 &&
      !(
        inside &&
        screenDistance([c.x, c.y], x, y) < screenDistance(selected.polygon[index] ?? [], x, y)
      )
    if (!corner && !inside) return false
    drag.current = {
      key: selected.key,
      index: corner ? index : null,
      from: point,
      polygon: selected.polygon,
      started: false,
    }
    return true
  }

  const moveGrabbed = ({ x, y }: Point) => {
    const current = drag.current
    const point = toPhoto(x, y)
    if (!current || !point) return
    if (!current.started) {
      current.started = true
      editor.beginEdit()
    }
    if (current.index === null) {
      // Measured from the grab point, so a hold stopped at the edge comes back under the finger.
      const { from, polygon } = current
      editor.moveHold(current.key, translate(polygon, point.x - from.x, point.y - from.y))
    } else {
      editor.moveVertex(current.key, current.index, [clamp01(point.x), clamp01(point.y)])
    }
  }

  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    const point = toPhoto(event.clientX, event.clientY)
    if (!point || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return

    if (drawing) {
      const first = drawing[0]
      if (
        first &&
        drawing.length >= MIN_POINTS &&
        screenDistance(first, event.clientX, event.clientY) < HIT_PX
      ) {
        const key = editor.finishDrawing()
        if (key !== null) setSelectedKey(key)
      } else {
        editor.addPoint([point.x, point.y])
      }
      return
    }

    if (selected && !insideSmaller(point)) {
      for (let i = 0; i < selected.polygon.length; i++) {
        const mid = edgeMidpoint(selected, i)
        if (screenDistance(mid, event.clientX, event.clientY) < HIT_PX) {
          editor.insertVertex(selected.key, i + 1, mid)
          return
        }
      }
    }
    setSelectedKey(smallestAt(point)?.key ?? null)
  }

  const controls = selected ? (
    <IconButton
      label={t('canvas.delete')}
      onClick={() => {
        editor.remove(selected.key)
        setSelectedKey(null)
      }}
      className="bg-ground"
    >
      <TrashIcon className="size-6" />
    </IconButton>
  ) : null

  return (
    <ZoomPan
      doubleTapZoom={false}
      maxScale={MAX_SCALE}
      controls={controls}
      grab={{ onGrab: grab, onMove: moveGrabbed, onEnd: () => (drag.current = null) }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={label}
        onClick={handleClick}
        className="size-full cursor-crosshair touch-manipulation"
      >
        <BlobImage blob={blob} width={width} height={height} />
        {holds.map((hold) => {
          const isSelected = hold.key === selected?.key
          const d = toPath(hold.polygon, width, height)
          const lineWidth = isSelected ? 2 : 1.1
          return (
            <g key={hold.key} strokeLinejoin="round">
              {/* Black edge, so the line also shows on white walls and holds. */}
              <path
                d={d}
                fill="none"
                vectorEffect="non-scaling-stroke"
                className="stroke-black"
                style={{ strokeWidth: px(lineWidth + 1.8) }}
              />
              <path
                d={d}
                vectorEffect="non-scaling-stroke"
                className={isSelected ? 'fill-white/10 stroke-accent' : 'fill-white/5 stroke-white'}
                style={{
                  strokeWidth: px(lineWidth),
                  strokeDasharray:
                    hold.source === WallHoldDtoSourceEnum.Detected
                      ? `${px(6)} ${px(4)}`
                      : undefined,
                  filter: isSelected ? 'drop-shadow(0 0 3px var(--accent))' : undefined,
                }}
              />
            </g>
          )
        })}
        {selected
          ? selected.polygon.map((p, i) => (
              <g key={i}>
                <Dot
                  x={edgeMidpoint(selected, i)[0] * width}
                  y={edgeMidpoint(selected, i)[1] * height}
                  size={4}
                  className="stroke-white/50"
                />
                <Dot
                  x={(p[0] ?? 0) * width}
                  y={(p[1] ?? 0) * height}
                  size={6}
                  className="stroke-accent/70"
                />
              </g>
            ))
          : null}
        {drawing && drawing.length > 0 ? (
          <>
            <path
              d={toPath(drawing, width, height).replace(/Z$/, '')}
              fill="none"
              vectorEffect="non-scaling-stroke"
              className="stroke-accent/70"
              style={{ strokeWidth: px(1.5) }}
            />
            {drawing.map((p, i) => (
              <Dot
                key={i}
                x={(p[0] ?? 0) * width}
                y={(p[1] ?? 0) * height}
                size={i === 0 && drawing.length >= MIN_POINTS ? 9 : 6}
                className="stroke-accent/70"
              />
            ))}
          </>
        ) : null}
      </svg>
    </ZoomPan>
  )
}

// A dot that keeps its size on screen at any zoom: a zero-length line with round caps.
function Dot({ x, y, size, className }: { x: number; y: number; size: number; className: string }) {
  return (
    <path
      d={`M${x} ${y}h0`}
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
      className={className}
      style={{ strokeWidth: px(size) }}
    />
  )
}
