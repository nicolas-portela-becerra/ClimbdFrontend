import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router-dom'
import showcase from '@/assets/showcase.webp'
import { useAuth } from '@/features/auth/useAuth'
import { defaultGymPath } from '@/features/gyms/defaultGymPath'
import { LANGUAGE_KEY, setLanguage } from '@/i18n'
import { cn } from '@/shared/lib/cn'
import { storage } from '@/shared/lib/storage'
import { Spinner } from '@/shared/ui/Spinner'

export default function Home() {
  const { status, user } = useAuth()

  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner />
      </div>
    )
  }
  if (status === 'authenticated') return <Navigate to={defaultGymPath(user)} replace />
  return <Landing />
}

const FEATURES = ['boulders', 'logbook', 'competitions'] as const

const LINK_BUTTON =
  'flex min-h-14 items-center justify-center border-2 px-6 font-cond text-lg font-bold tracking-wide uppercase transition-[scale] duration-150 ease-out active:scale-95 motion-reduce:active:scale-100'

function Landing() {
  // Spanish unless the user chose English, whatever the browser says: Googlebot browses in English, so
  // following the browser would get the English text indexed under the Spanish title.
  const [lng, setLng] = useState(() => (storage.get(LANGUAGE_KEY) === 'en' ? 'en' : 'es'))
  const { t } = useTranslation(['landing', 'common'], { lng })
  const otherLanguage = lng === 'es' ? 'en' : 'es'

  return (
    <div
      lang={lng}
      className="mx-auto grid min-h-dvh w-full max-w-5xl content-start gap-12 px-5 py-6"
    >
      <header className="flex items-center justify-between gap-4">
        <p className="font-display text-4xl leading-none font-extrabold uppercase">
          {t('common:appName')}
        </p>
        <button
          type="button"
          lang={otherLanguage}
          onClick={() => {
            setLng(otherLanguage)
            void setLanguage(otherLanguage)
          }}
          className="min-h-11 px-2 font-semibold text-accent underline underline-offset-4"
        >
          {t('switchLanguage')}
        </button>
      </header>

      <main className="grid gap-14">
        <section className="grid items-center gap-8 md:grid-cols-2">
          <div className="grid gap-5">
            <h1 className="font-display text-5xl leading-none font-extrabold text-balance uppercase md:text-6xl">
              {t('title')}
            </h1>
            <p className="text-lg">{t('intro')}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                to="/register"
                className={cn(LINK_BUTTON, 'border-accent bg-accent text-on-accent')}
              >
                {t('register')}
              </Link>
              <Link to="/login" className={cn(LINK_BUTTON, 'border-ink bg-surface text-ink')}>
                {t('login')}
              </Link>
            </div>
          </div>
          <img
            src={showcase}
            alt={t('wallAlt')}
            width={387}
            height={844}
            className="mx-auto border-2 border-ink"
          />
        </section>

        <section className="grid gap-6">
          <h2 className="font-display text-4xl leading-none font-extrabold uppercase">
            {t('featuresTitle')}
          </h2>
          <ul className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <li key={feature} className="grid content-start gap-2 border-t-2 border-ink pt-4">
                <h3 className="font-cond text-xl font-bold uppercase">
                  {t(`features.${feature}.title`)}
                </h3>
                <p>{t(`features.${feature}.text`)}</p>
              </li>
            ))}
          </ul>
          <p className="text-muted">{t('install')}</p>
        </section>
      </main>

      <footer className="border-t-2 border-line pt-2">
        <Link
          to="/terms"
          className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4"
        >
          {t('terms')}
        </Link>
      </footer>
    </div>
  )
}
