import { useActionState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LogbookEntryDto } from '@api'
import { useLogAscent, useUpdateAscent } from '@/api/queries/useAscentMutations'
import { useToast } from '@/shared/hooks/useToast'
import { Button } from '@/shared/ui/Button'
import { ModalHeader, ModalPanel } from '@/shared/ui/ModalPanel'
import { TextField } from '@/shared/ui/TextField'
import { saveErrorKey, toLocalInput, validateAscent, type AscentFormState } from '../actions'

type AscentModalProps = {
  open: boolean
  onClose: () => void
  boulderId: number
  // The ascent to edit; omit it to log a new one.
  entry?: LogbookEntryDto
}

export function AscentModal({ open, onClose, entry, ...rest }: AscentModalProps) {
  const { t } = useTranslation('logbook')
  const title = entry ? t('form.editTitle') : t('form.logTitle')
  return (
    <ModalPanel open={open} label={title}>
      <ModalHeader title={title} closeLabel={t('form.close')} onClose={onClose} />
      <AscentForm entry={entry} onClose={onClose} {...rest} />
    </ModalPanel>
  )
}

function AscentForm({
  boulderId,
  entry,
  onClose,
}: Omit<AscentModalProps, 'open' | 'entry'> & { entry: LogbookEntryDto | undefined }) {
  const { t } = useTranslation('logbook')
  const { showSuccess } = useToast()
  const log = useLogAscent()
  const update = useUpdateAscent()

  const submit = async (_previous: AscentFormState, data: FormData): Promise<AscentFormState> => {
    const field = (key: string) => {
      const value = data.get(key)
      return typeof value === 'string' ? value : ''
    }
    const values = { climbedOn: field('climbedOn'), attempts: field('attempts') }
    const { errors, request } = validateAscent(values)
    if (!request) return { fieldErrors: errors, values }
    try {
      if (entry) {
        await update.mutateAsync({ ascentId: entry.id, request })
      } else {
        await log.mutateAsync({ boulderId, request })
        showSuccess(t('form.logged'))
      }
      onClose()
      return { fieldErrors: {}, values }
    } catch (error) {
      return { fieldErrors: {}, formError: saveErrorKey(error), values }
    }
  }

  const [state, action, pending] = useActionState(submit, {
    fieldErrors: {},
    values: {
      climbedOn: toLocalInput(entry?.climbedOn ?? new Date()),
      attempts: entry?.attempts?.toString() ?? '',
    },
  })
  const error = (key: keyof AscentFormState['fieldErrors']) => {
    const errorKey = state.fieldErrors[key]
    return errorKey ? t(errorKey) : undefined
  }

  return (
    <form action={action} noValidate className="grid gap-3 px-5 pt-4 pb-8">
      {state.formError ? (
        <p role="alert" className="border-2 border-error bg-surface p-3 font-semibold">
          {t(state.formError)}
        </p>
      ) : null}
      <TextField
        name="attempts"
        inputMode="numeric"
        autoComplete="off"
        label={t('form.attempts')}
        defaultValue={state.values.attempts}
        error={error('attempts')}
      />
      <p className="text-sm text-muted">{t('form.attemptsHint')}</p>
      <TextField
        name="climbedOn"
        type="datetime-local"
        label={t('form.climbedOn')}
        defaultValue={state.values.climbedOn}
        error={error('climbedOn')}
      />
      <Button type="submit" variant="primary" loading={pending} className="mt-2">
        {entry ? t('form.save') : t('form.log')}
      </Button>
    </form>
  )
}
