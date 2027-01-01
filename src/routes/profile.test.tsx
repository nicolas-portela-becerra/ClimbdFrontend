import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { AuthContext } from '@/features/auth/useAuth'
import { ToastProvider } from '@/shared/ui/ToastProvider'
import Profile from './profile'

const api = vi.hoisted(() => ({ deleteCurrentUser: vi.fn() }))
vi.mock('@/api/client', () => ({ usersApi: api }))

const ATTEMPTS = 'climbd.attempts.1'
const PENDING = 'climbd.competition.1.10'

describe('Profile: delete account', () => {
  const logout = vi.fn().mockResolvedValue(undefined)

  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
    // jsdom has no matchMedia; the dialog asks it for prefers-reduced-motion
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    localStorage.setItem(ATTEMPTS, '{"42":3}')
    const competition = { id: 10, dateTo: new Date().toISOString() }
    localStorage.setItem(PENDING, JSON.stringify({ competition, send: 'pending' }))
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthContext
          value={{
            status: 'authenticated',
            user: { id: 1 },
            gymRoles: [],
            endReason: null,
            logout,
          }}
        >
          <ToastProvider>
            <Profile />
          </ToastProvider>
        </AuthContext>
      </QueryClientProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Delete account' }))
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('asks first, then deletes the account, its data on the phone and the session', async () => {
    api.deleteCurrentUser.mockResolvedValue(undefined)
    expect(api.deleteCurrentUser).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(logout).toHaveBeenCalled())
    expect(api.deleteCurrentUser).toHaveBeenCalledOnce()
    expect(localStorage.getItem(ATTEMPTS)).toBeNull()
    expect(localStorage.getItem(PENDING)).toBeNull()
  })

  it('keeps the session and the data when the server fails', async () => {
    api.deleteCurrentUser.mockRejectedValue(new Error('boom'))

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText("The account couldn't be deleted. Try again.")).toBeVisible()
    expect(logout).not.toHaveBeenCalled()
    expect(localStorage.getItem(ATTEMPTS)).not.toBeNull()
    expect(localStorage.getItem(PENDING)).not.toBeNull()
  })
})
