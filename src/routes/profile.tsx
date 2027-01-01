import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDeleteAccount } from '@/api/queries/useDeleteAccount'
import { useAuth } from '@/features/auth/useAuth'
import { forgetEntries, forgetSentEntries } from '@/features/competitions/entryStore'
import { forgetAttempts } from '@/features/logbook/attemptStore'
import { useToast } from '@/shared/hooks/useToast'
import { LogoutIcon } from '@/shared/icons'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'

export default function Profile() {
  const { t } = useTranslation()
  const { logout, user } = useAuth()
  const { showError, showSuccess } = useToast()
  const [loggingOut, setLoggingOut] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const remove = useDeleteAccount()

  // mutateAsync, so the session also ends if the user leaves this screen meanwhile.
  const deleteAccount = async () => {
    try {
      await remove.mutateAsync()
    } catch {
      setConfirming(false)
      showError(t('profile.deleteFailed'))
      return
    }
    if (user?.id !== undefined) {
      forgetEntries(user.id)
      forgetAttempts(user.id)
    }
    await logout()
    showSuccess(t('profile.deleted'))
  }

  return (
    <>
      <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
        <h1 className="font-display text-5xl leading-none font-extrabold uppercase">
          {t('routes.profile')}
        </h1>
        <Button
          aria-label={t('profile.logout')}
          loading={loggingOut}
          onClick={() => {
            setLoggingOut(true)
            if (user?.id !== undefined) forgetSentEntries(user.id)
            void logout()
          }}
          className="size-11 min-h-11 w-11 shrink-0 border-error bg-error px-0 text-black"
        >
          <LogoutIcon className="size-6" />
        </Button>
      </header>
      <div className="absolute inset-x-0 bottom-0 px-5 py-3">
        <Button onClick={() => setConfirming(true)} className="border-error text-error">
          {t('profile.delete')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title={t('profile.deleteTitle')}
        message={t('profile.deleteMessage')}
        cancelLabel={t('profile.deleteCancel')}
        confirmLabel={t('profile.deleteConfirm')}
        loading={remove.isPending || remove.isSuccess}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void deleteAccount()}
      />
    </>
  )
}
