import { storage } from '@/shared/lib/storage'

// The gym whose walls were opened last, so other screens (the logbook) can go back to it.
const KEY = 'climbd.lastGym'

export function getLastGym(): number | undefined {
  const id = Number(storage.get(KEY))
  return Number.isInteger(id) && id > 0 ? id : undefined
}

export function setLastGym(gymId: number): void {
  if (Number.isInteger(gymId) && gymId > 0) storage.set(KEY, String(gymId))
}
