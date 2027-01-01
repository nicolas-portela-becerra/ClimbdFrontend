import { storage } from '@/shared/lib/storage'

// Attempts at boulders not topped yet. The backend only stores tops, so they stay on this phone,
// one key per user so another account on the same phone never sees them.
// shortcut: entries of boulders never topped are never pruned; fine for hundreds, prune by age if it grows.
const keyOf = (userId: number) => `climbd.attempts.${userId}`

function readAll(userId: number): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(storage.get(keyOf(userId)) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

export function getAttempts(userId: number, boulderId: number): number {
  const attempts = readAll(userId)[boulderId]
  return typeof attempts === 'number' && attempts > 0 ? attempts : 0
}

// 0 forgets the boulder (after its top is logged, or when every attempt was removed).
export function setAttempts(userId: number, boulderId: number, attempts: number): void {
  const all = readAll(userId)
  if (attempts > 0) all[boulderId] = attempts
  else delete all[boulderId]
  if (Object.keys(all).length > 0) storage.set(keyOf(userId), JSON.stringify(all))
  else storage.remove(keyOf(userId))
}

// On account deletion.
export function forgetAttempts(userId: number): void {
  storage.remove(keyOf(userId))
}
