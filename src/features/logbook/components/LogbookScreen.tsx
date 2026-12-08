import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useMyFlashes } from '@/api/queries/useMyFlashes'
import { useMyLogbook } from '@/api/queries/useMyLogbook'
import { BackIcon } from '@/shared/icons'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Spinner } from '@/shared/ui/Spinner'
import { GradeChart } from './GradeChart'
import { LogbookRow } from './LogbookRow'

const LATEST_STEP = 20
// Rows each list shows before it scrolls inside its own box.
const VISIBLE_ROWS = 5

// The user's logbook in every gym: ascents per grade, latest ascents and latest flashes.
// `backTo`: where the back arrow goes (the last gym opened, or the gym list).
export function LogbookScreen({ backTo }: { backTo: string }) {
  const { t } = useTranslation(['logbook', 'common'])
  const logbook = useMyLogbook()
  const [shown, setShown] = useState(LATEST_STEP)

  let body: ReactNode
  if (logbook.isPending) {
    body = (
      <div className="grid place-items-center py-16">
        <Spinner />
      </div>
    )
  } else if (logbook.isError) {
    body = (
      <ErrorState
        title={t('common:error.title')}
        message={t('common:error.message')}
        action={{ label: t('common:error.retry'), onClick: () => void logbook.refetch() }}
      />
    )
  } else if (logbook.data.length === 0) {
    body = <ErrorState title={t('empty.title')} message={t('empty.message')} />
  } else {
    const entries = logbook.data
    body = (
      <>
        <Section title={t('stats.title')}>
          <GradeChart entries={entries} />
        </Section>
        <Section title={t('latest.title')}>
          <ScrollBox>
            <ul>
              {entries.slice(0, shown).map((entry) => (
                <LogbookRow key={entry.id} entry={entry} />
              ))}
            </ul>
            {shown < entries.length ? (
              <Button onClick={() => setShown((count) => count + LATEST_STEP)} className="mt-4">
                {t('latest.more')}
              </Button>
            ) : null}
          </ScrollBox>
        </Section>
        <Section title={t('flashes.title')}>
          <Flashes />
        </Section>
      </>
    )
  }

  return (
    <>
      <header className="flex items-center gap-1 px-2 pt-5 pb-3">
        <Link
          to={backTo}
          aria-label={t('back')}
          className="grid size-11 shrink-0 place-items-center"
        >
          <BackIcon className="size-6" />
        </Link>
        <h1 className="font-display text-5xl leading-none font-extrabold uppercase">
          {t('title')}
        </h1>
      </header>
      {body}
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-5 pt-4 pb-6">
      <h2 className="mb-3 font-display text-3xl leading-none font-extrabold uppercase">{title}</h2>
      {children}
    </section>
  )
}

// Shows the first VISIBLE_ROWS rows of the list inside it; the rest (and its load-more button) scroll
// within the box. Rows wrap to different heights, so the box ends where the next row starts.
function ScrollBox({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [maxHeight, setMaxHeight] = useState<number>()

  // No dependencies: rows are added, removed and edited on later renders; equal values don't re-render.
  useLayoutEffect(() => {
    const next = ref.current?.querySelectorAll<HTMLElement>(':scope > ul > li')[VISIBLE_ROWS]
    setMaxHeight(next?.offsetTop)
  })

  return (
    <div ref={ref} className="relative overflow-y-auto" style={{ maxHeight }}>
      {children}
    </div>
  )
}

function Flashes() {
  const { t } = useTranslation(['logbook', 'common'])
  const query = useMyFlashes()

  if (query.isPending) {
    return (
      <div className="grid place-items-center py-8">
        <Spinner />
      </div>
    )
  }
  if (query.isError) {
    return (
      <ErrorState
        title={t('common:error.title')}
        message={t('common:error.message')}
        action={{ label: t('common:error.retry'), onClick: () => void query.refetch() }}
      />
    )
  }

  const flashes = query.data.pages.flatMap((page) => page.content ?? [])
  if (flashes.length === 0) return <p className="text-muted">{t('flashes.empty')}</p>

  return (
    <>
      <ScrollBox>
        <ul>
          {flashes.map((entry) => (
            <LogbookRow key={entry.id} entry={entry} showAttempts={false} />
          ))}
        </ul>
        {query.isFetchNextPageError ? (
          <p role="alert" className="pt-3 text-sm font-semibold text-error">
            {t('flashes.loadMoreError')}
          </p>
        ) : null}
        {query.hasNextPage ? (
          <Button
            loading={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
            className="mt-4"
          >
            {t('flashes.more')}
          </Button>
        ) : null}
      </ScrollBox>
    </>
  )
}
