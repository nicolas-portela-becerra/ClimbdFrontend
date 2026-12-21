import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WallHoldDtoSourceEnum } from '@api'
import { useHoldMapEditor } from './useHoldMapEditor'

function draw(editor: ReturnType<typeof renderHook<ReturnType<typeof useHoldMapEditor>, unknown>>) {
  act(() => editor.result.current.startDrawing())
  for (const p of [
    [0.1, 0.1],
    [0.3, 0.1],
    [0.2, 0.3],
  ] as [number, number][]) {
    act(() => editor.result.current.addPoint(p))
  }
}

describe('useHoldMapEditor', () => {
  it('draws and closes an outline, and undoes it', () => {
    const editor = renderHook(() => useHoldMapEditor())
    draw(editor)
    let key: number | null = null
    act(() => {
      key = editor.result.current.finishDrawing()
    })
    expect(key).toBe(1)
    expect(editor.result.current.holds).toHaveLength(1)
    expect(editor.result.current.dirty).toBe(true)
    act(() => editor.result.current.undo())
    expect(editor.result.current.holds).toHaveLength(0)
    // Back to what was loaded: nothing to save, nothing to block leaving.
    expect(editor.result.current.dirty).toBe(false)
  })

  it('refuses to close an outline with fewer than 3 points', () => {
    const editor = renderHook(() => useHoldMapEditor())
    act(() => editor.result.current.startDrawing())
    act(() => editor.result.current.addPoint([0.1, 0.1]))
    let key: number | null = 0
    act(() => {
      key = editor.result.current.finishDrawing()
    })
    expect(key).toBeNull()
  })

  it('drags a vertex, turning a detected outline manual, and undoes the drag', () => {
    const initial = [
      {
        key: 1,
        id: 9,
        polygon: [
          [0.1, 0.1],
          [0.3, 0.1],
          [0.2, 0.3],
        ],
        source: WallHoldDtoSourceEnum.Detected,
      },
    ]
    const editor = renderHook(() => useHoldMapEditor(initial))
    act(() => editor.result.current.beginEdit())
    act(() => editor.result.current.moveVertex(1, 0, [0.0, 0.0]))
    expect(editor.result.current.holds[0]?.polygon[0]).toEqual([0, 0])
    expect(editor.result.current.holds[0]?.source).toBe('MANUAL')
    expect(editor.result.current.holds[0]?.id).toBe(9)
    act(() => editor.result.current.undo())
    expect(editor.result.current.holds[0]?.polygon[0]).toEqual([0.1, 0.1])
    expect(editor.result.current.dirty).toBe(false)
  })

  it('ignores a vertex move that would leave the outline without area', () => {
    const initial = [
      {
        key: 1,
        polygon: [
          [0.1, 0.1],
          [0.3, 0.1],
          [0.2, 0.3],
        ],
        source: WallHoldDtoSourceEnum.Manual,
      },
    ]
    const editor = renderHook(() => useHoldMapEditor(initial))
    // On the line through the other two vertices.
    act(() => editor.result.current.moveVertex(1, 2, [0.2, 0.1]))
    expect(editor.result.current.holds[0]?.polygon[2]).toEqual([0.2, 0.3])
  })

  it('counts deleting a hold and adding a vertex as changes', () => {
    const initial = [
      {
        key: 1,
        id: 9,
        polygon: [
          [0.1, 0.1],
          [0.3, 0.1],
          [0.2, 0.3],
        ],
        source: WallHoldDtoSourceEnum.Manual,
      },
    ]
    const editor = renderHook(() => useHoldMapEditor(initial))
    expect(editor.result.current.dirty).toBe(false)
    act(() => editor.result.current.insertVertex(1, 1, [0.2, 0.1]))
    expect(editor.result.current.dirty).toBe(true)
    act(() => editor.result.current.undo())
    act(() => editor.result.current.remove(1))
    expect(editor.result.current.dirty).toBe(true)
  })

  it('moves a whole hold, keeping its id and shape, as one undo step', () => {
    const polygon = [
      [0.1, 0.1],
      [0.3, 0.1],
      [0.2, 0.3],
    ]
    const initial = [{ key: 1, id: 9, polygon, source: WallHoldDtoSourceEnum.Detected }]
    const moved = polygon.map(([x = 0, y = 0]) => [x + 0.5, y + 0.2])
    const editor = renderHook(() => useHoldMapEditor(initial))
    act(() => editor.result.current.beginEdit())
    act(() =>
      editor.result.current.moveHold(
        1,
        polygon.map(([x = 0, y = 0]) => [x + 0.2, y]),
      ),
    )
    act(() => editor.result.current.moveHold(1, moved))
    expect(editor.result.current.holds[0]).toMatchObject({
      id: 9,
      polygon: moved,
      source: 'MANUAL',
    })
    act(() => editor.result.current.undo())
    expect(editor.result.current.holds[0]?.polygon).toEqual(polygon)
    expect(editor.result.current.dirty).toBe(false)
  })
})
