import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { refreshSession } from './session'
import { REFRESH_TOKEN_KEY } from './tokenStore'

describe('refreshSession', () => {
  beforeEach(() => localStorage.setItem(REFRESH_TOKEN_KEY, 'saved-token'))
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('drops the saved token when the server rejects it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
    expect(await refreshSession()).toBe('invalid')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it.each([429, 500, 502, 503])('keeps the saved token on a %i', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })))
    expect(await refreshSession()).toBe('unreachable')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('saved-token')
  })

  it('keeps the saved token when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network down')))
    expect(await refreshSession()).toBe('unreachable')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('saved-token')
  })
})
