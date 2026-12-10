import { useId } from 'react'
import { WallHoldMapStatusEnum, type HoldDto, type WallHoldMap } from '@api'
import { useWallImageData, useWallImageOriginal } from '@/api/queries/useWallImageBlob'
import { normalizeRole } from '@/shared/lib/holds'
import { BlobImage } from '@/shared/ui/BlobImage'
import { toPath } from '@/shared/lib/polygon'
import { HoldOutline } from '@/shared/ui/HoldOutline'
import { HoldRing } from '@/shared/ui/HoldRing'

type BoulderHoldsProps = {
  wallImageId: number
  holds: HoldDto[]
  label: string
  // The wall's hold map: holds linked to a mapped hold are drawn as its outline, but only while the map is
  // READY; otherwise (or without a map) every hold is its circle.
  map?: WallHoldMap | undefined
}

const STAGGER_MS = 45
const HOLE_FACTOR = 1.15

// The wall photo with the boulder's holds. Shows the display copy, then the full-resolution photo on top
// once it has downloaded (if the wall has one). Mounted only while a viewer is open, so closing the viewer
// stops that download.
export function BoulderHolds({ wallImageId, holds, label, map }: BoulderHoldsProps) {
  const maskId = useId()
  const wall = useWallImageData(wallImageId)
  // Only after the display copy, so the first view isn't slowed down.
  const full = useWallImageOriginal(wallImageId, { enabled: wall.isSuccess })
  if (!wall.data) return null
  // Pixel size of the display copy: holds are ratios of it, and the SVG keeps the whole photo visible.
  const { blob, width, height } = wall.data
  const placed = holds.filter(
    (hold) =>
      hold.coordX !== undefined && hold.coordY !== undefined && hold.radiusRatio !== undefined,
  )

  const outlines = new Map(
    map?.status === WallHoldMapStatusEnum.Ready
      ? map.holds.flatMap((mapped) =>
          mapped.id === undefined ? [] : [[mapped.id, mapped.polygon] as const],
        )
      : [],
  )
  const outlineOf = (hold: HoldDto) =>
    hold.wallHoldId === undefined ? undefined : outlines.get(hold.wallHoldId)

  // Holes cut around each hold, so everything else is dimmed. A mask with one path per hole, not one
  // combined path: there a hold inside another (a chip on a big mapped hold, overlapping circles) could
  // flip back to dimmed, depending on the fill rule and the direction each outline was drawn.
  const holes = placed.map((hold) => {
    const outline = outlineOf(hold)
    if (outline) return toPath(outline, width, height)
    const cx = (hold.coordX ?? 0) * width
    const cy = (hold.coordY ?? 0) * height
    const r = (hold.radiusRatio ?? 0) * width * HOLE_FACTOR
    return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
  })

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
      className="size-full"
    >
      <BlobImage blob={blob} fullBlob={full.data ?? undefined} width={width} height={height} />
      {placed.length > 0 ? (
        <>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
            <rect width={width} height={height} fill="white" />
            {holes.map((d, index) => (
              <path key={index} d={d} fill="black" />
            ))}
          </mask>
          <rect
            width={width}
            height={height}
            mask={`url(#${maskId})`}
            className="animate-stage-in fill-black/60 motion-reduce:animate-none"
          />
        </>
      ) : null}
      {placed.map((hold, index) => {
        const outline = outlineOf(hold)
        return outline ? (
          <HoldOutline
            key={hold.id ?? index}
            polygon={outline}
            width={width}
            height={height}
            role={normalizeRole(hold.color)}
            delayMs={index * STAGGER_MS}
          />
        ) : (
          <HoldRing
            key={hold.id ?? index}
            cx={(hold.coordX ?? 0) * width}
            cy={(hold.coordY ?? 0) * height}
            r={(hold.radiusRatio ?? 0) * width}
            role={normalizeRole(hold.color)}
            delayMs={index * STAGGER_MS}
          />
        )
      })}
    </svg>
  )
}
