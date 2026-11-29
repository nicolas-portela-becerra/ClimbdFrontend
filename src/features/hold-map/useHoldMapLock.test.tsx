import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ResponseError, WallHoldMapStatusEnum, type WallHoldMap } from '@api'
import { useHoldMapLock } from './useHoldMapLock'

const api = vi.hoisted(() => ({
  lockWallHoldMap: vi.fn(),
  unlockWallHoldMap: vi.fn(),
  getWallHoldMap: vi.fn(),
}))
vi.mock('@/api/client', () => ({ wallHoldsApi: api }))

const map: WallHoldMap = {
  wallImageId: 5,
  status: WallHoldMapStatusEnum.Ready,
  lockedBy: { userId: 2, name: 'Ana' },
  holds: [],
}
const conflict = () => new ResponseError(new Response(null, { status: 409 }))

function render(enabled = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useHoldMapLock(1, 5, enabled), { wrapper })
}

describe('useHoldMapLock', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.unlockWallHoldMap.mockResolvedValue(undefined)
    api.getWallHoldMap.mockResolvedValue(map)
  })

  it('takes the lock, then loads the map, and releases it on unmount', async () => {
    api.lockWallHoldMap.mockResolvedValue({ expiresAt: new Date() })
    const hook = render()
    await waitFor(() => expect(hook.result.current.lock.status).toBe('held'))
    expect(api.lockWallHoldMap).toHaveBeenCalledWith({ wallImageId: 5, gymId: 1 })
    hook.unmount()
    expect(api.unlockWallHoldMap).toHaveBeenCalledWith(
      { wallImageId: 5, gymId: 1 },
      { keepalive: true },
    )
  })

  it('does not release again after a save released it', async () => {
    api.lockWallHoldMap.mockResolvedValue({ expiresAt: new Date() })
    const hook = render()
    await waitFor(() => expect(hook.result.current.lock.status).toBe('held'))
    hook.result.current.markReleased()
    hook.unmount()
    expect(api.unlockWallHoldMap).not.toHaveBeenCalled()
  })

  it('shows who holds the lock when someone else is mapping', async () => {
    api.lockWallHoldMap.mockRejectedValue(conflict())
    const hook = render()
    await waitFor(() => expect(hook.result.current.lock).toEqual({ status: 'taken', name: 'Ana' }))
  })

  it('takes nothing while disabled', () => {
    render(false)
    expect(api.lockWallHoldMap).not.toHaveBeenCalled()
  })
})
