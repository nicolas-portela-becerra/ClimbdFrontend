import { useActionState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { activateAction, initialAuthFormState } from '@/features/auth/actions'
import { Button } from '@/shared/ui/Button'

export default function Activate() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token')
  const [state, action, pending] = useActionState(activateAction, initialAuthFormState)

  if (state.ok) {
    return (
      <section role="status" className="grid gap-4">
        <h1 className="font-cond text-2xl font-bold uppercase">{t('activate.doneTitle')}</h1>
        <p>{t('activate.done')}</p>
        <Button variant="primary" onClick={() => void navigate('/login')}>
          {t('login.submit')}
        </Button>
      </section>
    )
  }

  const error = token ? state.formError : 'errors.invalidLink'

  return (
    <section className="grid gap-4">
      <h1 className="font-cond text-2xl font-bold uppercase">{t('activate.title')}</h1>
      {error ? (
        <p role="alert" className="border-2 border-error bg-surface p-3 font-semibold">
          {t(error)}
        </p>
      ) : null}
      {/* Activates on click, not on load: email scanners open the link and would use up the token. */}
      {token ? (
        <form action={action}>
          <input type="hidden" name="token" value={token} />
          <Button type="submit" variant="primary" loading={pending}>
            {t('activate.submit')}
          </Button>
        </form>
      ) : null}
      <p className="text-muted">
        {t('register.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-accent underline underline-offset-4">
          {t('register.toLogin')}
        </Link>
      </p>
    </section>
  )
}
