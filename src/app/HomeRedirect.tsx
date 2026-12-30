import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { defaultGymPath } from '@/features/gyms/defaultGymPath'

export function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={defaultGymPath(user)} replace />
}
