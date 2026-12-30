import { afterEach, describe, expect, it, vi } from 'vitest'
import { startAnalytics, track } from './track'

const trackerScript = () => document.querySelector<HTMLScriptElement>('script[src^="/stats/"]')

afterEach(() => {
  trackerScript()?.remove()
  delete window.umami
  vi.unstubAllEnvs()
})

describe('startAnalytics', () => {
  it('loads nothing without a website id', () => {
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', '')
    startAnalytics()
    expect(trackerScript()).toBeNull()
  })

  it('loads the tracker without the URL hash, which carries the emailed tokens', () => {
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', 'site-id')
    startAnalytics()
    expect(trackerScript()?.getAttribute('data-website-id')).toBe('site-id')
    expect(trackerScript()?.getAttribute('data-exclude-hash')).toBe('true')
  })
})

describe('track', () => {
  it('does nothing when the tracker is missing', () => {
    expect(() => track('login')).not.toThrow()
  })

  it('sends the event to the tracker', () => {
    const umamiTrack = vi.fn()
    window.umami = { track: umamiTrack }
    track('boulder_created', { gymId: 1 })
    expect(umamiTrack).toHaveBeenCalledWith('boulder_created', { gymId: 1 })
  })
})
