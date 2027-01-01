import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router-dom'

export function AuthLayout() {
  const { t } = useTranslation()
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link
        to="/"
        className="mb-8 self-start font-display text-7xl leading-none font-extrabold uppercase"
      >
        {t('appName')}
      </Link>
      <Outlet />
    </main>
  )
}
