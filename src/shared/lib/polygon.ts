// Outlines are lists of [x, y] ratios of the photo (0..1), as the backend stores them.
export type Polygon = number[][]
type Point = { x: number; y: number }

// Ray casting; points on the edge may fall either way.
export function pointInPolygon(point: Point, polygon: Polygon): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi = 0, yi = 0] = polygon[i] ?? []
    const [xj = 0, yj = 0] = polygon[j] ?? []
    if (yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

// Signed area (shoelace) made positive.
export function area(polygon: Polygon): number {
  let sum = 0
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi = 0, yi = 0] = polygon[i] ?? []
    const [xj = 0, yj = 0] = polygon[j] ?? []
    sum += xj * yi - xi * yj
  }
  return Math.abs(sum) / 2
}

// Average of the vertices: good enough for the roughly convex outlines of holds.
export function centroid(polygon: Polygon): Point {
  const n = polygon.length || 1
  return {
    x: polygon.reduce((sum, p) => sum + (p[0] ?? 0), 0) / n,
    y: polygon.reduce((sum, p) => sum + (p[1] ?? 0), 0) / n,
  }
}

// Circle around the centroid reaching the farthest vertex, as the boulder holds store it:
// the radius is a ratio of the photo WIDTH, so distances are measured in pixels (needs the photo size).
export function enclosingCircle(
  polygon: Polygon,
  size: { width: number; height: number },
): { x: number; y: number; r: number } {
  const c = centroid(polygon)
  const far = Math.max(
    0,
    ...polygon.map((p) =>
      Math.hypot(((p[0] ?? 0) - c.x) * size.width, ((p[1] ?? 0) - c.y) * size.height),
    ),
  )
  return { ...c, r: far / size.width }
}

// SVG path of the outline, scaled to the photo's pixels.
export function toPath(polygon: Polygon, width: number, height: number): string {
  return (
    polygon
      .map(([x = 0, y = 0], i) => `${i === 0 ? 'M' : 'L'}${x * width} ${y * height}`)
      .join('') + 'Z'
  )
}

// Shifts the outline, stopping at the photo's edge without deforming it. Every point stays within 0..1:
// the backend rejects a whole save over one point outside.
export function translate(polygon: Polygon, dx: number, dy: number): Polygon {
  const xs = polygon.map((p) => p[0] ?? 0)
  const ys = polygon.map((p) => p[1] ?? 0)
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
  const x = Math.min(Math.max(dx, -Math.min(...xs)), 1 - Math.max(...xs))
  const y = Math.min(Math.max(dy, -Math.min(...ys)), 1 - Math.max(...ys))
  return polygon.map(([px = 0, py = 0]) => [clamp01(px + x), clamp01(py + y)])
}
