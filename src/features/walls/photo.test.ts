import { describe, expect, it } from 'vitest'
import { MAX_UPLOAD_BYTES, validatePhoto } from './photo'

const file = (type: string, size: number) => new Blob([new Uint8Array(size)], { type })

describe('validatePhoto', () => {
  it('accepts JPEG up to 25 MB', () => {
    expect(MAX_UPLOAD_BYTES).toBe(25 * 1024 * 1024)
    expect(validatePhoto(file('image/jpeg', MAX_UPLOAD_BYTES))).toBeNull()
  })

  it('rejects other types and files over 25 MB', () => {
    expect(validatePhoto(file('image/png', 1000))).toBe('errors.wrongType')
    expect(validatePhoto(file('image/webp', 1000))).toBe('errors.wrongType')
    expect(validatePhoto(file('image/gif', 1000))).toBe('errors.wrongType')
    expect(validatePhoto(file('image/jpeg', MAX_UPLOAD_BYTES + 1))).toBe('errors.tooLarge')
  })
})
