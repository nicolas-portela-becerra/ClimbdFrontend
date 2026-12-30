import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() =>
  Promise.resolve(new Response()),
)

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockClear()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
})

async function report(dsn: string) {
  vi.stubEnv('VITE_SENTRY_DSN', dsn)
  await import('./monitoring')
  const Sentry = await import('@sentry/react')
  Sentry.captureException(new Error('boom'))
  await Sentry.flush(1000)
  await Sentry.close()
}

it('reports nothing without a DSN', async () => {
  await report('')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('reports through the same origin, without the emailed token or sessions', async () => {
  window.history.replaceState(null, '', '/reset-password#token=one-time-value')
  await report('http://key@localhost:8001/2')

  expect(new Set(fetchMock.mock.calls.map(([url]) => url))).toEqual(new Set(['/monitoring']))
  const body = fetchMock.mock.calls.map(([, init]) => init.body as string).join('\n')
  expect(body).toContain('boom')
  expect(body).toContain('/reset-password')
  expect(body).not.toContain('one-time-value')
  expect(body).not.toContain('"type":"session"')
})
