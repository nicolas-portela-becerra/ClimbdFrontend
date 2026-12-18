import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ResponseError } from '@api'
import {
  activateAction,
  forgotPasswordAction,
  initialAuthFormState,
  resetPasswordAction,
} from './actions'

const api = vi.hoisted(() => ({
  authActivate: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}))
vi.mock('@/api/client', () => ({
  publicAuthApi: api,
  usersApi: api,
  registerAuthHandlers: vi.fn(),
}))

const badRequest = () => new ResponseError(new Response(null, { status: 400 }))

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  Object.entries(values).forEach(([key, value]) => data.set(key, value))
  return data
}

beforeEach(() => vi.resetAllMocks())

describe('resetPasswordAction', () => {
  const reset = (password: string, confirmPassword = password) =>
    resetPasswordAction(initialAuthFormState, form({ token: 'tok', password, confirmPassword }))

  it('sends the token and the new password', async () => {
    expect((await reset('12345678')).ok).toBe(true)
    expect(api.resetPassword).toHaveBeenCalledWith({
      resetPasswordRequest: { token: 'tok', password: '12345678' },
    })
  })

  it('rejects bad passwords without using up the link', async () => {
    const length = { password: 'errors.passwordLength' }
    expect((await reset('1234567')).fieldErrors).toEqual(length)
    expect((await reset('a'.repeat(73))).fieldErrors).toEqual(length)
    expect((await reset('ñ'.repeat(37))).fieldErrors).toEqual(length) // 74 bytes
    expect((await reset('12345678', '87654321')).fieldErrors).toEqual({
      confirmPassword: 'errors.passwordMismatch',
    })
    expect(api.resetPassword).not.toHaveBeenCalled()
  })

  it('shows a bad link for 400', async () => {
    api.resetPassword.mockRejectedValue(badRequest())
    expect(await reset('12345678')).toMatchObject({ ok: false, formError: 'errors.invalidLink' })
  })
})

describe('activateAction', () => {
  it('activates, and shows a bad link for 400', async () => {
    const activate = () => activateAction(initialAuthFormState, form({ token: 'tok' }))
    expect((await activate()).ok).toBe(true)
    expect(api.authActivate).toHaveBeenCalledWith({ tokenRequest: { token: 'tok' } })
    api.authActivate.mockRejectedValue(badRequest())
    expect(await activate()).toMatchObject({ ok: false, formError: 'errors.invalidLink' })
  })
})

describe('forgotPasswordAction', () => {
  it('only sends well-formed emails', async () => {
    const forgot = (email: string) => forgotPasswordAction(initialAuthFormState, form({ email }))
    expect((await forgot('nope')).fieldErrors).toEqual({ email: 'errors.emailInvalid' })
    expect(api.forgotPassword).not.toHaveBeenCalled()
    expect((await forgot(' marta@x.com ')).ok).toBe(true)
    expect(api.forgotPassword).toHaveBeenCalledWith({ emailRequest: { email: 'marta@x.com' } })
  })
})
