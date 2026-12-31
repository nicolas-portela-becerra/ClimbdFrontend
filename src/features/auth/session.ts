import type { Gender, UserGymRoleDto } from '@api'
import type { AuthResponse, UserDto } from '@api'
import { publicAuthApi, registerAuthHandlers, usersApi, type RefreshOutcome } from '@/api/client'
import { apiErrorKind } from '@/shared/lib/apiError'
import { REFRESH_TOKEN_KEY, tokenStore } from './tokenStore'

export type SessionChange = {
  user: UserDto | null
  gymRoles: UserGymRoleDto[]
  expired: boolean
}

const listeners = new Set<(change: SessionChange) => void>()

export function subscribeSession(listener: (change: SessionChange) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function emit(change: SessionChange): void {
  listeners.forEach((listener) => listener(change))
}

function start(response: AuthResponse): { user: UserDto; gymRoles: UserGymRoleDto[] } {
  const { accessToken, refreshToken, user, gymRoles } = response
  if (!accessToken || !refreshToken || !user) throw new Error('Incomplete auth response')
  const roles = gymRoles ?? []
  tokenStore.set({ accessToken, refreshToken })
  emit({ user, gymRoles: roles, expired: false })
  return { user, gymRoles: roles }
}

export async function login(email: string, password: string): Promise<UserDto> {
  return start(await publicAuthApi.authLogin({ loginRequest: { email, password } })).user
}

// Registering does not start a session: the user goes to the login screen afterwards.
export async function register(
  name: string,
  email: string,
  password: string,
  gender: Gender,
): Promise<void> {
  await publicAuthApi.authRegister({ registerRequest: { name, email, password, gender } })
}

let inflight: Promise<RefreshOutcome> | null = null

// One refresh at a time: concurrent 401s (and StrictMode's double boot) share the same promise.
export function refreshSession(): Promise<RefreshOutcome> {
  inflight ??= doRefresh().finally(() => {
    inflight = null
  })
  return inflight
}

async function doRefresh(): Promise<RefreshOutcome> {
  const refreshToken = tokenStore.getRefresh()
  if (!refreshToken) return 'invalid'
  try {
    start(await publicAuthApi.authRefresh({ refreshRequest: { refreshToken } }))
    return 'ok'
  } catch (error) {
    // Only a 401 means the token was rejected; after a 429, a 5xx or a network error it is still valid.
    if (apiErrorKind(error) === 'unauthorized') {
      tokenStore.clear()
      return 'invalid'
    }
    return 'unreachable'
  }
}

export async function logout(): Promise<void> {
  const refreshToken = tokenStore.getRefresh()
  if (refreshToken) {
    try {
      await publicAuthApi.authLogout({ refreshRequest: { refreshToken } })
    } catch {
      // logout is idempotent on the server; the local session is cleared regardless
    }
  }
  tokenStore.clear()
  emit({ user: null, gymRoles: [], expired: false })
}

// On app start: exchange the saved refresh token for a session. Returns the session or null.
export async function bootSession(): Promise<{ user: UserDto; gymRoles: UserGymRoleDto[] } | null> {
  if (!tokenStore.getRefresh()) return null
  const outcome = await refreshSession()
  // 'unreachable' keeps the saved token; the user sees the login screen and a reload retries
  return outcome === 'ok' ? { user: currentUser!, gymRoles: currentGymRoles } : null
}

let currentUser: UserDto | null = null
let currentGymRoles: UserGymRoleDto[] = []
subscribeSession(({ user, gymRoles }) => {
  currentUser = user
  currentGymRoles = gymRoles
})

// Fetches the user and their per-gym roles from the server, without touching the tokens. Used after a
// role change (adding/removing staff) or a new default gym, so the UI updates without waiting for the
// next refresh.
export async function refreshRoles(): Promise<void> {
  try {
    const { user, gymRoles } = await usersApi.getCurrentUser()
    if (user) emit({ user, gymRoles: gymRoles ?? [], expired: false })
  } catch {
    // Roles refresh lazily elsewhere (login/refresh every 15 minutes); a failed fetch is not fatal.
  }
}

// Another tab logged out (or storage was cleared): drop the in-memory session here too.
export function watchOtherTabs(): () => void {
  const onStorage = (event: StorageEvent) => {
    if ((event.key === null || event.key === REFRESH_TOKEN_KEY) && event.newValue === null) {
      tokenStore.clear()
      emit({ user: null, gymRoles: [], expired: false })
    }
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

registerAuthHandlers({
  getAccessToken: tokenStore.getAccess,
  refresh: refreshSession,
  onSessionExpired: () => {
    tokenStore.clear()
    emit({ user: null, gymRoles: [], expired: true })
  },
})
