import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { defaultGymPath } from '@/features/gyms/defaultGymPath'
import { LANGUAGE_KEY, setLanguage } from '@/i18n'
import { cn } from '@/shared/lib/cn'
import { storage } from '@/shared/lib/storage'
import { GradeTape } from '@/shared/ui/GradeTape'
import { HoldRing } from '@/shared/ui/HoldRing'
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
          <ExampleWall label={t('wallAlt')} />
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

// Holds of the drawn example. Those with a role belong to the boulder; the rest are other holds of the wall.
const HOLDS: { x: number; y: number; r: number; role?: number }[] = [
  { x: 120, y: 330, r: 20, role: 0 },
  { x: 178, y: 318, r: 18, role: 0 },
  { x: 232, y: 244, r: 22, role: 1 },
  { x: 156, y: 186, r: 19, role: 1 },
  { x: 244, y: 128, r: 21, role: 1 },
  { x: 206, y: 52, r: 25, role: 3 },
  { x: 96, y: 408, r: 12, role: 2 },
  { x: 214, y: 396, r: 13, role: 2 },
  { x: 60, y: 252, r: 17 },
  { x: 70, y: 96, r: 21 },
  { x: 326, y: 80, r: 16 },
  { x: 338, y: 206, r: 22 },
  { x: 316, y: 330, r: 18 },
]

function ExampleWall({ label }: { label: string }) {
  return (
    <div className="relative border-2 border-ink bg-surface">
      <svg viewBox="0 0 400 460" role="img" aria-label={label} className="block w-full">
        {HOLDS.map(({ x, y, r, role }) => (
          <g key={`${x}-${y}`}>
            <ellipse
              cx={x}
              cy={y}
              rx={r}
              ry={r * 0.72}
              transform={`rotate(${(x + y) % 60} ${x} ${y})`}
              className={role === undefined ? 'fill-muted opacity-30' : 'fill-muted'}
            />
            {role === undefined ? null : <HoldRing cx={x} cy={y} r={r * 1.35} role={role} />}
          </g>
        ))}
      </svg>
      <div aria-hidden className="absolute right-4 bottom-4">
        <GradeTape grade="6B" />
      </div>
    </div>
  )
}
