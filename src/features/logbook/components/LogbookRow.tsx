import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { LogbookEntryDto } from '@api'
import { useDeleteAscent } from '@/api/queries/useAscentMutations'
import { useToast } from '@/shared/hooks/useToast'
import { cn } from '@/shared/lib/cn'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DropdownMenu, type MenuItem } from '@/shared/ui/DropdownMenu'
import { GradeTape } from '@/shared/ui/GradeTape'
import { UNGRADED } from '../actions'
import { AscentModal } from './AscentModal'

type LogbookRowProps = {
  entry: LogbookEntryDto
  // Flashes always took 1 attempt: their rows leave it out.
  showAttempts?: boolean
}

const rowClass = 'grid min-h-16 grid-cols-[5.5rem_1fr] items-center gap-3 py-3.5 pr-11'

export function LogbookRow({ entry, showAttempts = true }: LogbookRowProps) {
  const { t, i18n } = useTranslation('logbook')
  const details = [
    entry.gymName,
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(entry.climbedOn),
  ]
  if (showAttempts && entry.attempts != null) {
    details.push(t('row.attempts', { count: entry.attempts }))
  }

  const content = (
    <>
      <GradeTape grade={entry.grade ?? UNGRADED} />
      <span className="min-w-0">
        <span className="block font-cond text-xl leading-tight font-bold break-words uppercase">
          {entry.boulderName}
        </span>
        <span className="mt-0.5 block text-sm text-muted">{details.join(' · ')}</span>
        {entry.boulderDeleted ? (
          <span className="mt-0.5 block text-sm text-muted">{t('row.deleted')}</span>
        ) : null}
      </span>
    </>
  )

  return (
    <li className="relative border-b-2 border-line">
      {/* A deleted boulder and its wall answer 404: the row can't open it. */}
      {entry.boulderDeleted ? (
        <div className={cn(rowClass, 'opacity-60')}>{content}</div>
      ) : (
        <Link
          to={`/gyms/${entry.gymId}/walls/${entry.wallImageId}?boulder=${entry.boulderId}`}
          className={cn(rowClass, 'active:bg-surface')}
        >
          {content}
        </Link>
      )}
      <div className="absolute inset-y-0 right-0 flex items-center">
        <AscentMenu entry={entry} />
      </div>
    </li>
  )
}

// Edit (only while the boulder exists) or delete the ascent.
function AscentMenu({ entry }: { entry: LogbookEntryDto }) {
  const { t } = useTranslation('logbook')
  const { showError } = useToast()
  const remove = useDeleteAscent()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const items: MenuItem[] = []
  if (!entry.boulderDeleted) items.push({ label: t('menu.edit'), onSelect: () => setEditing(true) })
  items.push({ label: t('menu.delete'), onSelect: () => setConfirming(true), destructive: true })

  return (
    <>
      <DropdownMenu label={t('menu.label', { name: entry.boulderName })} items={items} />
      <AscentModal
        open={editing}
        onClose={() => setEditing(false)}
        boulderId={entry.boulderId}
        entry={entry}
      />
      <ConfirmDialog
        open={confirming}
        title={t('delete.title')}
        message={t('delete.message', { name: entry.boulderName })}
        cancelLabel={t('delete.cancel')}
        confirmLabel={t('delete.confirm')}
        loading={remove.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          remove.mutate(entry.id, {
            onSuccess: () => setConfirming(false),
            onError: () => {
              setConfirming(false)
              showError(t('delete.failed'))
            },
          })
        }
      />
    </>
  )
}
