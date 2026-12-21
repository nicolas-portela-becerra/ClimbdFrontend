import { useState } from 'react'
import { WallHoldDtoSourceEnum, type WallHoldDto } from '@api'
import { area, type Polygon } from '@/shared/lib/polygon'

export type MapHold = {
  // Key inside the editor; `id` is the server's, absent on holds not saved yet.
  key: number
  id?: number
  polygon: Polygon
  source: WallHoldDtoSourceEnum
  confidence?: number
}

export const MIN_POINTS = 3
export const MAX_POINTS = 64
export const MAX_HOLDS = 1000
// Backend rejects outlines without area.
const MIN_AREA = 1e-6

export function holdsFromDto(holds: WallHoldDto[]): MapHold[] {
  return holds.map((hold, index) => ({
    key: index + 1,
    ...(hold.id !== undefined ? { id: hold.id } : {}),
    polygon: hold.polygon,
    source: hold.source,
    ...(hold.confidence !== undefined ? { confidence: hold.confidence } : {}),
  }))
}

export function toDto(hold: MapHold): WallHoldDto {
  return {
    ...(hold.id !== undefined ? { id: hold.id } : {}),
    polygon: hold.polygon,
    source: hold.source,
    ...(hold.confidence !== undefined ? { confidence: hold.confidence } : {}),
  }
}

export const isValidOutline = (polygon: Polygon) =>
  polygon.length >= MIN_POINTS && polygon.length <= MAX_POINTS && area(polygon) > MIN_AREA

// Index of the hold whose outline contains the point (the smallest one wins, so holds drawn over
// bigger ones stay reachable) lives in the canvas; the pure state changes are here.

type State = {
  holds: MapHold[]
  history: MapHold[][]
  nextKey: number
  // Vertices of the outline being drawn, or null when not drawing.
  drawing: Polygon | null
  // The holds as loaded. Undo restores earlier arrays by reference, so `holds !== base` means changed.
  base: MapHold[]
}

export function useHoldMapEditor(initial: MapHold[] = [], initialDirty = false) {
  const [state, setState] = useState<State>(() => ({
    holds: initial,
    history: [],
    nextKey: Math.max(0, ...initial.map((hold) => hold.key)) + 1,
    drawing: null,
    base: initial,
  }))

  const commit = (change: (holds: MapHold[]) => MapHold[]) =>
    setState((s) => ({
      ...s,
      holds: change(s.holds),
      history: [...s.history, s.holds],
    }))

  return {
    holds: state.holds,
    drawing: state.drawing,
    // A restored draft differs from the server even before any edit.
    dirty: initialDirty || state.holds !== state.base,
    canUndo: state.history.length > 0,
    startDrawing: () => setState((s) => ({ ...s, drawing: [] })),
    cancelDrawing: () => setState((s) => ({ ...s, drawing: null })),
    addPoint: (point: [number, number]) =>
      setState((s) =>
        s.drawing && s.drawing.length < MAX_POINTS ? { ...s, drawing: [...s.drawing, point] } : s,
      ),
    undoPoint: () => setState((s) => (s.drawing ? { ...s, drawing: s.drawing.slice(0, -1) } : s)),
    // Closes the outline; returns the new hold's key, or null when it isn't a valid outline.
    finishDrawing: (): number | null => {
      if (!state.drawing || !isValidOutline(state.drawing) || state.holds.length >= MAX_HOLDS) {
        return null
      }
      const key = state.nextKey
      const hold: MapHold = {
        key,
        polygon: state.drawing,
        source: WallHoldDtoSourceEnum.Manual,
      }
      setState((s) => ({
        ...s,
        holds: [...s.holds, hold],
        history: [...s.history, s.holds],
        nextKey: key + 1,
        drawing: null,
      }))
      return key
    },
    // Call once before a vertex drag, so undo restores the outline.
    beginEdit: () => setState((s) => ({ ...s, history: [...s.history, s.holds] })),
    // A move that would leave the outline without area (the backend rejects it) is ignored.
    moveVertex: (key: number, index: number, point: [number, number]) =>
      setState((s) => {
        const hold = s.holds.find((h) => h.key === key)
        const polygon = hold?.polygon.map((p, i) => (i === index ? point : p))
        if (!hold || !polygon || !isValidOutline(polygon)) return s
        // A reshaped detected outline is reviewed by a human: it becomes manual.
        const moved = { ...hold, source: WallHoldDtoSourceEnum.Manual, polygon }
        return { ...s, holds: s.holds.map((h) => (h.key === key ? moved : h)) }
      }),
    // Moves the whole outline (call beginEdit first). Same shape and id, so linked boulder holds follow.
    moveHold: (key: number, polygon: Polygon) =>
      setState((s) => ({
        ...s,
        holds: s.holds.map((h) =>
          h.key === key ? { ...h, source: WallHoldDtoSourceEnum.Manual, polygon } : h,
        ),
      })),
    insertVertex: (key: number, index: number, point: [number, number]) =>
      commit((holds) =>
        holds.map((hold) =>
          hold.key === key && hold.polygon.length < MAX_POINTS
            ? {
                ...hold,
                source: WallHoldDtoSourceEnum.Manual,
                polygon: [...hold.polygon.slice(0, index), point, ...hold.polygon.slice(index)],
              }
            : hold,
        ),
      ),
    remove: (key: number) => commit((holds) => holds.filter((hold) => hold.key !== key)),
    undo: () =>
      setState((s) => {
        const previous = s.history.at(-1)
        return previous ? { ...s, holds: previous, history: s.history.slice(0, -1) } : s
      }),
  }
}
