import { describe, expect, it } from 'vitest'
import { area, centroid, enclosingCircle, pointInPolygon, toPath, translate } from './polygon'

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

  it('moves an outline, stopping at the photo edge without deforming it', () => {
    expect(translate(square, 0.1, -0.1)[0]?.[0]).toBeCloseTo(0.3)
    expect(translate(square, 0.1, -0.1)[0]?.[1]).toBeCloseTo(0.1)
    // Far past the bottom right corner: stops there, still 0.2 × 0.2.
    const moved = translate(square, 5, 5)
    expect(moved[2]).toEqual([1, 1])
    expect(moved[0]?.[0]).toBeCloseTo(0.8)
    expect(moved[0]?.[1]).toBeCloseTo(0.8)
    expect(translate(square, -5, 0)[0]).toEqual([0, 0.2])
    expect(moved.flat().every((v) => v >= 0 && v <= 1)).toBe(true)
  })
})
