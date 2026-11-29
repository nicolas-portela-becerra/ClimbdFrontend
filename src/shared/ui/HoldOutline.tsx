import { cn } from '@/shared/lib/cn'
import { FOOT_ROLE, ROLE_COLOR_VAR, ROLE_STROKE } from '@/shared/lib/holds'
import { toPath, type Polygon } from '@/shared/lib/polygon'

type HoldOutlineProps = {
  polygon: Polygon
  // Pixel size of the photo the outline's ratios refer to.
  width: number
  height: number
  role: number
  delayMs?: number
  glow?: boolean
}

// The outline of a mapped hold, styled like HoldRing: role colour, dashed for foot holds.
export function HoldOutline({
  polygon,
  width,
  height,
  role,
  delayMs = 0,
  glow = false,
}: HoldOutlineProps) {
  const color = ROLE_COLOR_VAR[role]
  const d = toPath(polygon, width, height)
  return (
    <g
      className="origin-center animate-ring-in [transform-box:fill-box] motion-reduce:animate-none"
      style={{
        animationDelay: `${delayMs}ms`,
        ...(glow
          ? { filter: `drop-shadow(0 0 6px var(${color})) drop-shadow(0 0 14px var(${color}))` }
          : {}),
      }}
    >
      <path
        d={d}
        fill="none"
        strokeWidth={5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-black/70"
      />
      <path
        d={d}
        fill="none"
        strokeWidth={3}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={cn(ROLE_STROKE[role], role === FOOT_ROLE && '[stroke-dasharray:6_4]')}
      />
    </g>
  )
}
