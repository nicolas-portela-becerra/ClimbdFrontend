import type { ParseKeys } from 'i18next'

// Limits enforced by the backend (it also rejects photos over 50 MP, which can't be checked here
// without decoding the photo). Walls are JPEG only: unlike gym logos, they never need transparency.
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
export const WALL_PHOTO_TYPES = ['image/jpeg'] as const

export function validatePhoto(file: Blob): ParseKeys<'walls'> | null {
  if (!(WALL_PHOTO_TYPES as readonly string[]).includes(file.type)) return 'errors.wrongType'
  if (file.size > MAX_UPLOAD_BYTES) return 'errors.tooLarge'
  return null
}
