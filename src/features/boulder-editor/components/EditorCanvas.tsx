import { useRef, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useWallImageData } from '@/api/queries/useWallImageBlob'
import type { WallHoldDto } from '@api'
import { MinusIcon, PlusIcon, TrashIcon } from '@/shared/icons'
import { area, enclosingCircle, pointInPolygon, toPath } from '@/shared/lib/polygon'
import { BlobImage } from '@/shared/ui/BlobImage'
import { HoldOutline } from '@/shared/ui/HoldOutline'
import { HoldRing } from '@/shared/ui/HoldRing'
import { IconButton } from '@/shared/ui/IconButton'
import { Spinner } from '@/shared/ui/Spinner'
import { ZoomPan } from '@/shared/ui/ZoomPan'
import {
  clampRadius,
  findHold,
  MAX_RADIUS,
  MIN_RADIUS,
  RADIUS_STEP,
  type EditorHold,
  type MappedLink,
} from '../useHoldEditor'

type Point = { x: number; y: number }

type EditorCanvasProps = {
  wallImageId: number
  holds: EditorHold[]
  label: string
  // Selected hold (owned by the flow, so picking a role can change it) and its setter.
  selectedId: number | null
  onSelect: (id: number | null) => void
  // The wall's READY hold map. A tap inside one of its outlines links that mapped hold.
  map?: WallHoldDto[] | undefined
  // A tap on empty photo (ratios of the photo); `link` when it fell inside a mapped hold, and `point` is then
  // the outline's centre.
  onTap: (point: Point, link?: MappedLink) => void
  // Called once before a hold is moved, resized or deleted.
  onEditStart: () => void
  onChange: (id: number, patch: Partial<Pick<EditorHold, 'x' | 'y' | 'r'>>) => void
  onRemove: (id: number) => void
}

type Drag = { id: number; offset: Point; started: boolean }

// The wall photo with zoom/pan. Tapping a hold selects it (it glows): drag it to move it, use + and -
// to resize it, or delete it. Tapping empty photo deselects, or marks a new hold when none is selected.
export function EditorCanvas({
  wallImageId,
  holds,
  label,
  selectedId,
  onSelect,
  map,
  onTap,
  onEditStart,
  onChange,
  onRemove,
}: EditorCanvasProps) {
  const { t } = useTranslation('editor')
  const wall = useWallImageData(wallImageId)
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)

  if (!wall.data) {
    return (
      <div className="grid size-full place-items-center text-white">
        <Spinner />
      </div>
    )
  }
  const { blob, width, height } = wall.data
  const size = { width, height }
  const selected = holds.find((hold) => hold.id === selectedId)
  // Outline of a linked hold (only while the map is passed in, i.e. READY).
  const outlineOf = (hold: EditorHold) =>
    hold.wallHoldId === undefined ? undefined : map?.find((m) => m.id === hold.wallHoldId)?.polygon
  // Size on the photo in px², to compare outlines with circles.
  const pixels = (hold: EditorHold) => {
    const outline = outlineOf(hold)
    return outline ? area(outline) * width * height : Math.PI * (hold.r * width) ** 2
  }

  // Screen position → position on the photo (ratios); may fall outside 0..1.
  const toPhotoRaw = (clientX: number, clientY: number): Point | null => {
    const matrix = svgRef.current?.getScreenCTM()
    if (!matrix) return null
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse())
    return { x: point.x / width, y: point.y / height }
  }
  const inside = (p: Point) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1

  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    const point = toPhotoRaw(event.clientX, event.clientY)
    if (!point || !inside(point)) return
    const hit = holds[findHold(holds, point, size, outlineOf)]
    // The smallest free outline under the tap (holds already used by this boulder are in `holds`).
    const mapped = map
      ?.filter(
        (m) =>
          m.id !== undefined &&
          !holds.some((hold) => hold.wallHoldId === m.id) &&
          pointInPolygon(point, m.polygon),
      )
      .sort((a, b) => area(a.polygon) - area(b.polygon))[0]
    // A free mapped hold drawn on top of a bigger used one wins, so it can still be added.
    const mappedIsSmaller =
      mapped !== undefined && (!hit || area(mapped.polygon) * width * height < pixels(hit))
    if (hit && !mappedIsSmaller) onSelect(hit.id)
    else if (selected) onSelect(null)
    else if (mapped?.id === undefined) onTap(point)
    else {
      const circle = enclosingCircle(mapped.polygon, size)
      onTap({ x: circle.x, y: circle.y }, { wallHoldId: mapped.id, r: circle.r })
    }
  }

  const grab = ({ x, y }: Point) => {
    const point = toPhotoRaw(x, y)
    const hit = point && holds[findHold(holds, point, size, outlineOf)]
    // A linked hold has the shape of its outline: it can't be moved.
    if (!point || !hit || hit.wallHoldId !== undefined) return false
    onSelect(hit.id)
    drag.current = {
      id: hit.id,
      offset: { x: hit.x - point.x, y: hit.y - point.y },
      started: false,
    }
    return true
  }

  const moveGrabbed = ({ x, y }: Point) => {
    const current = drag.current
    const point = toPhotoRaw(x, y)
    if (!current || !point) return
    if (!current.started) {
      current.started = true
      onEditStart()
    }
    onChange(current.id, {
      x: Math.min(1, Math.max(0, point.x + current.offset.x)),
      y: Math.min(1, Math.max(0, point.y + current.offset.y)),
    })
  }

  const resizeSelected = (delta: number) => {
    if (!selected) return
    onEditStart()
    onChange(selected.id, { r: clampRadius(selected.r + delta) })
  }

  const controls = selected ? (
    <>
      {selected.wallHoldId === undefined ? (
        <>
          <IconButton
            label={t('hold.bigger')}
            onClick={() => resizeSelected(RADIUS_STEP)}
            disabled={selected.r >= MAX_RADIUS}
            className="bg-ground disabled:opacity-50"
          >
            <PlusIcon className="size-6" />
          </IconButton>
          <IconButton
            label={t('hold.smaller')}
            onClick={() => resizeSelected(-RADIUS_STEP)}
            disabled={selected.r <= MIN_RADIUS}
            className="bg-ground disabled:opacity-50"
          >
            <MinusIcon className="size-6" />
          </IconButton>
        </>
      ) : null}
      <IconButton
        label={t('hold.delete')}
        onClick={() => {
          onRemove(selected.id)
          onSelect(null)
        }}
        className="bg-ground"
      >
        <TrashIcon className="size-6" />
      </IconButton>
    </>
  ) : null

  return (
    <ZoomPan
      doubleTapZoom={false}
      zoomButtons={false}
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
        {map?.map((m) => (
          <path
            key={m.id}
            d={toPath(m.polygon, width, height)}
            fill="none"
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
            className="stroke-white/40"
          />
        ))}
        {holds.map((hold) => {
          const polygon = outlineOf(hold)
          return polygon ? (
            <HoldOutline
              key={hold.id}
              polygon={polygon}
              width={width}
              height={height}
              role={hold.role}
              glow={hold.id === selected?.id}
            />
          ) : (
            <HoldRing
              key={hold.id}
              cx={hold.x * width}
              cy={hold.y * height}
              r={hold.r * width}
              role={hold.role}
              glow={hold.id === selected?.id}
            />
          )
        })}
      </svg>
    </ZoomPan>
  )
}
