import { useTranslation } from 'react-i18next'
import { useSetDefaultGym } from '@/api/queries/useSetDefaultGym'
import { useToast } from '@/shared/hooks/useToast'
import { StarIcon } from '@/shared/icons'
import { cn } from '@/shared/lib/cn'
import { IconButton } from '@/shared/ui/IconButton'

type DefaultGymButtonProps = {
  gymId: number
  isDefault: boolean
  onChanged: () => void
}

// Star that makes this gym the one the app opens on, or stops it from being it.
export function DefaultGymButton({ gymId, isDefault, onChanged }: DefaultGymButtonProps) {
  const { t } = useTranslation('gyms')
  const { showError, showSuccess } = useToast()
  const save = useSetDefaultGym()

  const toggle = () =>
    save.mutate(isDefault ? undefined : gymId, {
      onSuccess: () => {
        onChanged()
        if (!isDefault) showSuccess(t('favourite.saved'))
      },
      onError: () => showError(t('favourite.failed')),
    })

  return (
    <IconButton
      label={t('favourite.label')}
      aria-pressed={isDefault}
      disabled={save.isPending}
      onClick={toggle}
    >
      <StarIcon className={cn('size-6', isDefault && 'fill-current')} />
    </IconButton>
  )
}
