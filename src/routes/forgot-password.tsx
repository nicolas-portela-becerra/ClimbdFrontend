import { useActionState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { forgotPasswordAction, initialAuthFormState } from '@/features/auth/actions'
import { Button } from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/TextField'

export default function ForgotPassword() {
  const { t } = useTranslation('auth')
  const [state, action, pending] = useActionState(forgotPasswordAction, initialAuthFormState)

  return (
    <section className="grid gap-4">
      <h1 className="font-cond text-2xl font-bold uppercase">{t('forgotPassword.title')}</h1>
      {state.ok ? (
        <p role="status" className="border-2 border-accent bg-accent-field p-3 font-semibold">
          {t('forgotPassword.sent')}
        </p>
      ) : (
        <form action={action} noValidate className="grid gap-3">
          <p className="text-muted">{t('forgotPassword.intro')}</p>
          {state.formError ? (
            <p role="alert" className="border-2 border-error bg-surface p-3 font-semibold">
              {t(state.formError)}
            </p>
          ) : null}
          <TextField
            name="email"
            type="email"
            autoComplete="email"
            label={t('fields.email')}
            defaultValue={state.values.email}
            error={state.fieldErrors.email ? t(state.fieldErrors.email) : undefined}
          />
          <Button type="submit" variant="primary" loading={pending} className="mt-2">
            {t('forgotPassword.submit')}
          </Button>
        </form>
      )}
      <Link
        to="/login"
        className="inline-flex min-h-11 items-center justify-self-start font-semibold text-accent underline underline-offset-4"
      >
        {t('forgotPassword.toLogin')}
      </Link>
    </section>
  )
}
