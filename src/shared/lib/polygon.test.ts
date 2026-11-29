import { describe, expect, it } from 'vitest'
import { area, centroid, enclosingCircle, pointInPolygon, toPath } from './polygon'

const square = [
  [0.2, 0.2],
  [0.4, 0.2],
  [0.4, 0.4],
  [0.2, 0.4],
]

describe('polygon', () => {
  it('detects points inside and outside', () => {
    expect(pointInPolygon({ x: 0.3, y: 0.3 }, square)).toBe(true)
    expect(pointInPolygon({ x: 0.5, y: 0.3 }, square)).toBe(false)
  })

  it('computes area and centroid', () => {
    expect(area(square)).toBeCloseTo(0.04)
    expect(centroid(square).x).toBeCloseTo(0.3)
    expect(centroid(square).y).toBeCloseTo(0.3)
  })

  it('measures the enclosing radius in pixels relative to the width', () => {
    const { r } = enclosingCircle(square, { width: 1000, height: 500 })
    // farthest vertex: dx 100px, dy 50px
    expect(r).toBeCloseTo(Math.hypot(100, 50) / 1000)
  })

  it('builds an SVG path in pixels', () => {
    expect(toPath(square, 100, 100)).toBe('M20 20L40 20L40 40L20 40Z')
  })
})
