import type { ParseKeys } from 'i18next'
import { Gender } from '@api'
import { publicAuthApi, usersApi } from '@/api/client'
import { apiErrorKind } from '@/shared/lib/apiError'
import { track } from '@/shared/lib/track'
import { login, register } from './session'

type AuthKey = ParseKeys<'auth'>
type Field = 'name' | 'email' | 'confirmEmail' | 'password' | 'confirmPassword' | 'gender'

export type AuthFormState = {
  ok: boolean
  fieldErrors: Partial<Record<Field, AuthKey>>
  formError?: AuthKey
  values: { name: string; email: string; confirmEmail: string; gender: string }
}

export const initialAuthFormState: AuthFormState = {
  ok: false,
  fieldErrors: {},
  values: { name: '', email: '', confirmEmail: '', gender: '' },
}

const EMAIL = /^\S+@\S+\.\S+$/

export function validateCredentials(
  input: { name?: string; email: string; password: string },
  requireName: boolean,
): Partial<Record<Field, AuthKey>> {
  const errors: Partial<Record<Field, AuthKey>> = {}
  if (requireName && !input.name?.trim()) errors.name = 'errors.nameRequired'
  if (!input.email.trim()) errors.email = 'errors.emailRequired'
  else if (!EMAIL.test(input.email.trim())) errors.email = 'errors.emailInvalid'
  if (!input.password) errors.password = 'errors.passwordRequired'
  return errors
}

// Sign-up asks for the email and the password twice. Emails are compared ignoring case and
// surrounding spaces; passwords exactly. A repeat field is only checked when its first field is fine.
export function validateConfirmations(
  input: { email: string; confirmEmail: string; password: string; confirmPassword: string },
  firstErrors: Partial<Record<Field, AuthKey>>,
): Partial<Record<Field, AuthKey>> {
  const errors: Partial<Record<Field, AuthKey>> = {}
  if (
    !firstErrors.email &&
    input.email.trim().toLowerCase() !== input.confirmEmail.trim().toLowerCase()
  ) {
    errors.confirmEmail = 'errors.emailMismatch'
  }
  if (!firstErrors.password && input.password !== input.confirmPassword) {
    errors.confirmPassword = 'errors.passwordMismatch'
  }
  return errors
}

function text(data: FormData, key: string): string {
  const value = data.get(key)
  return typeof value === 'string' ? value : ''
}

export async function loginAction(
  _previous: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  const email = text(data, 'email').trim()
  const password = text(data, 'password')
  const values = { name: '', email, confirmEmail: '', gender: '' }

  const fieldErrors = validateCredentials({ email, password }, false)
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors, values }

  try {
    await login(email, password)
    track('login')
    return { ok: true, fieldErrors: {}, values }
  } catch (error) {
    return { ok: false, fieldErrors: {}, formError: loginErrorKey(error), values }
  }
}

// 401: wrong credentials. 423 (Locked): the account exists but is deactivated.
export function loginErrorKey(error: unknown): AuthKey {
  switch (apiErrorKind(error)) {
    case 'unauthorized':
      return 'errors.invalidCredentials'
    case 'locked':
      return 'errors.notActivated'
    case 'forbidden':
      return 'errors.inactive'
    case 'network':
      return 'errors.network'
    default:
      return 'errors.unknown'
  }
}

export async function registerAction(
  _previous: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  const name = text(data, 'name').trim()
  const email = text(data, 'email').trim()
  const confirmEmail = text(data, 'confirmEmail').trim()
  const password = text(data, 'password')
  const confirmPassword = text(data, 'confirmPassword')
  const rawGender = text(data, 'gender')
  const values = { name, email, confirmEmail, gender: rawGender }
  const gender = toGender(rawGender)

  const firstErrors = validateCredentials({ name, email, password }, true)
  const fieldErrors = {
    ...firstErrors,
    ...validateConfirmations({ email, confirmEmail, password, confirmPassword }, firstErrors),
    ...(gender ? {} : { gender: 'errors.genderRequired' as const }),
  }
  if (Object.keys(fieldErrors).length > 0 || !gender) return { ok: false, fieldErrors, values }

  try {
    await register(name, email, password, gender)
    track('signup')
    return { ok: true, fieldErrors: {}, values }
  } catch (error) {
    const formError: AuthKey =
      apiErrorKind(error) === 'conflict'
        ? 'errors.emailTaken'
        : requestErrorKey(error, 'errors.invalid')
    return { ok: false, fieldErrors: {}, formError, values }
  }
}

// `invalid` is the message for a 400, the only status whose meaning depends on the form.
function requestErrorKey(error: unknown, invalid: AuthKey): AuthKey {
  const kind = apiErrorKind(error)
  return kind === 'invalid' ? invalid : kind === 'network' ? 'errors.network' : 'errors.unknown'
}

export async function forgotPasswordAction(
  _previous: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  const email = text(data, 'email').trim()
  const values = { ...initialAuthFormState.values, email }

  const { email: emailError } = validateCredentials({ email, password: '' }, false)
  if (emailError) return { ok: false, fieldErrors: { email: emailError }, values }

  try {
    await usersApi.forgotPassword({ emailRequest: { email } })
    return { ok: true, fieldErrors: {}, values }
  } catch (error) {
    const formError = requestErrorKey(error, 'errors.emailInvalid')
    return { ok: false, fieldErrors: {}, formError, values }
  }
}

export async function resetPasswordAction(
  _previous: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  const token = text(data, 'token')
  const password = text(data, 'password')

  // The backend limit is 72 bytes, not characters. Checked here so that a 400 can only mean a bad link.
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return { ...initialAuthFormState, fieldErrors: { password: 'errors.passwordLength' } }
  }
  if (password !== text(data, 'confirmPassword')) {
    return { ...initialAuthFormState, fieldErrors: { confirmPassword: 'errors.passwordMismatch' } }
  }

  try {
    await usersApi.resetPassword({ resetPasswordRequest: { token, password } })
    return { ...initialAuthFormState, ok: true }
  } catch (error) {
    return { ...initialAuthFormState, formError: requestErrorKey(error, 'errors.invalidLink') }
  }
}

export async function activateAction(
  _previous: AuthFormState,
  data: FormData,
): Promise<AuthFormState> {
  try {
    await publicAuthApi.authActivate({ tokenRequest: { token: text(data, 'token') } })
    return { ...initialAuthFormState, ok: true }
  } catch (error) {
    return { ...initialAuthFormState, formError: requestErrorKey(error, 'errors.invalidLink') }
  }
}

export const GENDERS = Object.values(Gender)

function toGender(value: string): Gender | null {
  return GENDERS.find((gender) => gender === value) ?? null
}
