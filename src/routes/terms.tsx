import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

const CONTACT_EMAIL = 'contact@climbd.net'
const LINK = 'font-semibold text-accent underline underline-offset-4'

export default function Terms() {
  const { t } = useTranslation('terms')

  return (
    <main className="mx-auto grid w-full max-w-prose gap-6 px-5 py-8">
      <Link to="/" className={`inline-flex min-h-11 items-center justify-self-start ${LINK}`}>
        {t('back')}
      </Link>
      <header className="grid gap-2">
        <h1 className="font-display text-5xl leading-none font-extrabold uppercase">
          {t('title')}
        </h1>
        <p className="text-muted">{t('updated')}</p>
      </header>
      {t('sections', { returnObjects: true }).map((section) => (
        <section key={section.title} className="grid gap-1">
          <h2 className="font-cond text-xl font-bold">{section.title}</h2>
          <p>{section.text}</p>
        </section>
      ))}
      <section className="grid gap-1">
        <h2 className="font-cond text-xl font-bold">{t('contactTitle')}</h2>
        <p>
          {t('contactText')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </main>
  )
}
