import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogAscent } from '@/api/queries/useAscentMutations'
import { useToast } from '@/shared/hooks/useToast'
import { MinusIcon, PlusIcon } from '@/shared/icons'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { IconButton } from '@/shared/ui/IconButton'
import { saveErrorKey } from '../actions'
import { getAttempts, setAttempts } from '../attemptStore'

type AscentControlsProps = { userId: number; boulderId: number }

// Attempt counter (bottom left) and Top (bottom right) of an open boulder. Every change is saved on
// the phone at once, so leaving the boulder without a top keeps the attempts for next time.
export function AscentControls({ userId, boulderId }: AscentControlsProps) {
  const { t } = useTranslation('logbook')
  const [attempts, setState] = useState(() => getAttempts(userId, boulderId))
  const [confirming, setConfirming] = useState(false)
  const { showError, showSuccess } = useToast()
  const log = useLogAscent()

  const change = (next: number) => {
    setState(next)
    setAttempts(userId, boulderId, next)
  }

  // Logged now; topping with no attempts counted is a flash (1 attempt). Date and attempts can be
  // edited later from the logbook.
  const logTop = () =>
    log.mutate(
      { boulderId, request: { climbedOn: new Date(), attempts: Math.max(1, attempts) } },
      {
        onSuccess: () => {
          setConfirming(false)
          change(0)
          showSuccess(t('form.logged'))
        },
        onError: (error) => {
          setConfirming(false)
          showError(t(saveErrorKey(error)))
        },
      },
    )

  return (
    <div className="flex items-end justify-between gap-3">
      <div
        role="group"
        aria-label={t('counter.label')}
        className="flex items-center border-2 border-ink bg-ground"
      >
        <IconButton
          label={t('counter.less')}
          disabled={attempts === 0}
          onClick={() => change(attempts - 1)}
          className="size-14 disabled:opacity-40"
        >
          <MinusIcon className="size-7" />
        </IconButton>
        <output
          aria-live="polite"
          aria-label={t('counter.label')}
          className="min-w-12 text-center font-display text-4xl leading-none font-black"
        >
          {attempts}
        </output>
        <IconButton
          label={t('counter.more')}
          disabled={attempts >= 999}
          onClick={() => change(attempts + 1)}
          className="size-14 disabled:opacity-40"
        >
          <PlusIcon className="size-7" />
        </IconButton>
      </div>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-14 min-w-28 border-2 border-accent bg-accent px-5 font-display text-3xl font-black text-on-accent uppercase transition-[scale] duration-150 ease-out active:scale-95 motion-reduce:active:scale-100"
      >
        {t('counter.top')}
      </button>
      {/* An accidental tap on Top logs nothing until it's confirmed. */}
      <ConfirmDialog
        open={confirming}
        title={t('confirm.title')}
        cancelLabel={t('confirm.no')}
        confirmLabel={t('confirm.yes')}
        destructive={false}
        loading={log.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={logTop}
      />
    </div>
  )
}
