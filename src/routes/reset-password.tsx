import { useActionState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { initialAuthFormState, resetPasswordAction } from '@/features/auth/actions'
import { Button } from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/TextField'

export default function ResetPassword() {
  const { t } = useTranslation('auth')
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token')
  const [state, action, pending] = useActionState(resetPasswordAction, initialAuthFormState)

  if (state.ok) return <Navigate to="/login" replace state={{ notice: 'passwordChanged' }} />

  const error = token ? state.formError : 'errors.invalidLink'

  return (
    <section className="grid gap-4">
      <h1 className="font-cond text-2xl font-bold uppercase">{t('resetPassword.title')}</h1>
      {error ? (
        <p role="alert" className="border-2 border-error bg-surface p-3 font-semibold">
          {t(error)}
        </p>
      ) : null}
      {token ? (
        <form action={action} noValidate className="grid gap-3">
          <input type="hidden" name="token" value={token} />
          <TextField
            name="password"
            type="password"
            autoComplete="new-password"
            label={t('fields.newPassword')}
            error={state.fieldErrors.password ? t(state.fieldErrors.password) : undefined}
          />
          <TextField
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            label={t('fields.confirmPassword')}
            error={
              state.fieldErrors.confirmPassword ? t(state.fieldErrors.confirmPassword) : undefined
            }
          />
          <Button type="submit" variant="primary" loading={pending} className="mt-2">
            {t('resetPassword.submit')}
          </Button>
        </form>
      ) : null}
      <Link
        to="/forgot-password"
        className="inline-flex min-h-11 items-center justify-self-start font-semibold text-accent underline underline-offset-4"
      >
        {t('resetPassword.newLink')}
      </Link>
    </section>
  )
}
