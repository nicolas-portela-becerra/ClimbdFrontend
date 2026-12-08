import { useTranslation } from 'react-i18next'
import type { LogbookEntryDto } from '@api'
import { gradeBars } from '../actions'

// Ascents per grade: one bar per grade of the scale, easiest on the left.
export function GradeChart({ entries }: { entries: LogbookEntryDto[] }) {
  const { t } = useTranslation('logbook')
  const bars = gradeBars(entries)
  const max = Math.max(1, ...bars.map((bar) => bar.count))

  return (
    <ul aria-label={t('stats.label')} className="flex h-52 justify-center gap-0.5">
      {bars.map(({ grade, count }) => (
        <li key={grade} className="flex max-w-16 min-w-0 flex-1 flex-col">
          <span className="sr-only">{t('stats.bar', { grade, count })}</span>
          <div
            aria-hidden="true"
            className="flex flex-1 flex-col justify-end border-b-2 border-ink pt-5"
          >
            <div className="relative bg-accent" style={{ height: `${(count / max) * 100}%` }}>
              {count > 0 ? (
                <span className="absolute inset-x-0 bottom-full text-center font-cond text-xs font-bold">
                  {count}
                </span>
              ) : null}
            </div>
          </div>
          {/* Up to 25 labels must fit side by side at 390px: they read bottom to top. */}
          <span
            aria-hidden="true"
            className="mt-1 h-9 rotate-180 self-center font-cond text-xs font-bold [writing-mode:vertical-rl]"
          >
            {grade}
          </span>
        </li>
      ))}
    </ul>
  )
}
