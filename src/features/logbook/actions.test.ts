import { describe, expect, it } from 'vitest'
import { FontGrade, type LogbookEntryDto } from '@api'
import { gradeBars, toLocalInput, validateAscent } from './actions'

const now = new Date(2026, 11, 8, 18, 0)

describe('validateAscent', () => {
  it('builds the request from the local date and the attempts', () => {
    const { request } = validateAscent({ climbedOn: '2026-12-08T17:30', attempts: ' 3 ' }, now)
    expect(request).toEqual({ climbedOn: new Date(2026, 11, 8, 17, 30), attempts: 3 })
  })

  it('leaves attempts out when empty (not counted)', () => {
    const { request } = validateAscent({ climbedOn: '2026-12-08T17:30', attempts: '' }, now)
    expect(request).toEqual({ climbedOn: new Date(2026, 11, 8, 17, 30) })
  })

  it('accepts up to 5 minutes ahead and rejects later', () => {
    expect(
      validateAscent({ climbedOn: toLocalInput(new Date(2026, 11, 8, 18, 5)), attempts: '' }, now)
        .request,
    ).not.toBeNull()
    expect(validateAscent({ climbedOn: '2026-12-08T18:06', attempts: '' }, now).errors).toEqual({
      climbedOn: 'errors.future',
    })
  })

  it.each(['0', '1000', '2.5', 'x'])('rejects %s attempts', (attempts) => {
    expect(validateAscent({ climbedOn: '2026-12-08T17:30', attempts }, now).errors).toEqual({
      attempts: 'errors.attempts',
    })
  })

  it('requires a date', () => {
    expect(validateAscent({ climbedOn: '', attempts: '' }, now).errors).toEqual({
      climbedOn: 'errors.dateRequired',
    })
  })
})

describe('gradeBars', () => {
  const entry = (grade?: FontGrade) => ({ grade }) as LogbookEntryDto

  it('spans from the easiest to the hardest grade climbed, empty grades in between included', () => {
    const bars = gradeBars([entry(FontGrade.F7A_PLUS), entry(FontGrade.F6A), entry(FontGrade.F6A)])
    expect(bars.map((bar) => bar.grade)).toEqual([
      '6A',
      '6A+',
      '6B',
      '6B+',
      '6C',
      '6C+',
      '7A',
      '7A+',
    ])
    expect(bars[0]).toEqual({ grade: '6A', count: 2 })
    expect(bars[1]).toEqual({ grade: '6A+', count: 0 })
    expect(bars.at(-1)).toEqual({ grade: '7A+', count: 1 })
  })

  it('adds a last "?" bar for ungraded ascents only when there are some', () => {
    expect(gradeBars([entry(FontGrade.F5), entry()])).toEqual([
      { grade: '5', count: 1 },
      { grade: '?', count: 1 },
    ])
    expect(gradeBars([entry()])).toEqual([{ grade: '?', count: 1 }])
  })
})
