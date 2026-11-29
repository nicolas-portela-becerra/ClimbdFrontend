import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { WallHoldMap } from '@api'
import { wallHoldsApi } from '@/api/client'
import { fetchWallHoldMap } from '@/api/queries/useWallHoldMap'
import { apiErrorKind } from '@/shared/lib/apiError'

// The backend lock lasts 2 minutes; renewing it 4 times as often survives a missed beat or two.
export const HEARTBEAT_MS = 30_000

export type HoldMapLock =
  | { status: 'pending' }
  // The map is loaded after the lock is taken, so nobody changed it since.
  | { status: 'held'; map: WallHoldMap; lost: boolean }
  // Someone else is mapping the wall (name may be empty if their lock ended meanwhile).
  | { status: 'taken'; name: string }
  | { status: 'error' }

// Takes the wall's editing lock while mounted and `enabled`, renews it, and releases it on unmount unless
// `markReleased` says a save already did. Nobody can take a live lock, so `lost` only happens when
// renewals failed long enough for it to expire and someone else took it.
export function useHoldMapLock(gymId: number, wallImageId: number, enabled = true) {
  const queryClient = useQueryClient()
  const [lock, setLock] = useState<HoldMapLock>({ status: 'pending' })
  const [attempt, setAttempt] = useState(0)
  const released = useRef(false)
  // Renew only a lock we hold: renewing takes a free lock, which must not happen behind a 'lost' screen.
  const renewing = lock.status === 'held' && !lock.lost

  useEffect(() => {
    if (!enabled) return
    let active = true
    released.current = false
    const params = { wallImageId, gymId }
    wallHoldsApi
      .lockWallHoldMap(params)
      .then(() => fetchWallHoldMap(queryClient, wallImageId))
      .then((map) => {
        if (active) setLock({ status: 'held', map, lost: false })
      })
      .catch(async (error: unknown) => {
        if (!active) return
        if (apiErrorKind(error) !== 'conflict') return setLock({ status: 'error' })
        const map = await fetchWallHoldMap(queryClient, wallImageId).catch(() => undefined)
        if (active) setLock({ status: 'taken', name: map?.lockedBy?.name ?? '' })
      })
    return () => {
      active = false
      // keepalive: also sent when the tab is closing. Releases only if this user holds the lock.
      if (!released.current) {
        void wallHoldsApi.unlockWallHoldMap(params, { keepalive: true }).catch(() => undefined)
      }
    }
  }, [enabled, gymId, wallImageId, queryClient, attempt])

  useEffect(() => {
    if (!renewing) return
    const beat = setInterval(() => {
      if (released.current) return
      wallHoldsApi.lockWallHoldMap({ wallImageId, gymId }).catch((error: unknown) => {
        // A network blip is retried on the next beat; a conflict means the lock is gone.
        if (apiErrorKind(error) === 'conflict') {
          setLock((current) => (current.status === 'held' ? { ...current, lost: true } : current))
        }
      })
    }, HEARTBEAT_MS)
    return () => clearInterval(beat)
  }, [renewing, gymId, wallImageId])

  return {
    lock,
    retry: () => {
      setLock({ status: 'pending' })
      setAttempt((n) => n + 1)
    },
    // After a save that released the lock (or before handing it back some other way).
    markReleased: () => {
      released.current = true
    },
    markLost: () =>
      setLock((current) => (current.status === 'held' ? { ...current, lost: true } : current)),
  }
}
