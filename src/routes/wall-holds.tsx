import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { canSet } from '@/features/auth/gymRoles'
import { useAuth } from '@/features/auth/useAuth'
import { HoldMapScreen } from '@/features/hold-map/components/HoldMapScreen'
import { ErrorState } from '@/shared/ui/ErrorState'

// Only staff of the gym map holds; the backend enforces the same rule.
export default function WallHolds() {
  const { t } = useTranslation('holdMap')
  const navigate = useNavigate()
  const { gymId, wallId } = useParams()
  const { user, gymRoles } = useAuth()
  const gym = Number(gymId)
  const wall = Number(wallId)

  if (!Number.isInteger(gym) || !Number.isInteger(wall) || user?.id === undefined) return null
  if (!canSet(user, gymRoles, gym)) {
    return (
      <ErrorState
        title={t('forbidden.title')}
        message={t('forbidden.message')}
        action={{ label: t('forbidden.back'), onClick: () => void navigate(`/gyms/${gym}`) }}
      />
    )
  }
  return <HoldMapScreen gymId={gym} wallId={wall} userId={user.id} />
}
