import { describe, expect, it } from 'vitest'
import type { LogbookEntryDto } from '@api'
import { upsertEntry } from './useAscentMutations'

const row = (id: number, climbedOn: string): LogbookEntryDto => ({
  id,
  boulderId: 1,
  climbedOn: new Date(climbedOn),
  boulderName: 'B',
  wallImageId: 1,
  boulderDeleted: false,
  gymId: 1,
  gymName: 'G',
})

describe('upsertEntry', () => {
  const list = [row(3, '2026-11-03T10:00:00Z'), row(1, '2026-11-01T10:00:00Z')]

  it('inserts a back-logged ascent in date order', () => {
    expect(upsertEntry(list, row(5, '2026-11-02T10:00:00Z')).map((r) => r.id)).toEqual([3, 5, 1])
  })

  it('replaces an edited ascent and moves it to its new date', () => {
    expect(upsertEntry(list, row(1, '2026-11-04T10:00:00Z')).map((r) => r.id)).toEqual([1, 3])
  })

  it('breaks ties between ascents at the same moment by id, newest first', () => {
    expect(upsertEntry(list, row(4, '2026-11-03T10:00:00Z')).map((r) => r.id)).toEqual([4, 3, 1])
  })
})
