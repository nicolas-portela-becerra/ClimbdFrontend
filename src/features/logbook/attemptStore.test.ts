import { beforeEach, describe, expect, it } from 'vitest'
import { getAttempts, setAttempts } from './attemptStore'

describe('attemptStore', () => {
  beforeEach(() => localStorage.clear())

  it('keeps attempts per user and boulder', () => {
    setAttempts(1, 42, 3)
    setAttempts(2, 42, 5)
    expect(getAttempts(1, 42)).toBe(3)
    expect(getAttempts(2, 42)).toBe(5)
    expect(getAttempts(1, 7)).toBe(0)
  })

  it('forgets a boulder at 0 and drops the key when none is left', () => {
    setAttempts(1, 42, 3)
    setAttempts(1, 42, 0)
    expect(getAttempts(1, 42)).toBe(0)
    expect(localStorage.getItem('climbd.attempts.1')).toBeNull()
  })

  it('reads corrupt data as no attempts', () => {
    localStorage.setItem('climbd.attempts.1', '{oops')
    expect(getAttempts(1, 42)).toBe(0)
  })
})
