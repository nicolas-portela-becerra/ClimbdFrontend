import { beforeEach, describe, expect, it } from 'vitest'
import { getLastGym, setLastGym } from './lastGym'

describe('lastGym', () => {
  beforeEach(() => localStorage.clear())

  it('remembers the last gym', () => {
    setLastGym(3)
    setLastGym(7)
    expect(getLastGym()).toBe(7)
  })

  it('ignores missing, invalid or bad ids', () => {
    expect(getLastGym()).toBeUndefined()
    setLastGym(NaN)
    expect(getLastGym()).toBeUndefined()
    localStorage.setItem('climbd.lastGym', 'abc')
    expect(getLastGym()).toBeUndefined()
  })
})
