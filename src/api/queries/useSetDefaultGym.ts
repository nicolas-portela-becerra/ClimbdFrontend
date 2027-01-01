import { useMutation } from '@tanstack/react-query'
import { usersApi } from '@/api/client'

// Without a gym the user's default is removed.
export function useSetDefaultGym() {
  return useMutation({
    mutationFn: (gymId: number | undefined) =>
      usersApi.setDefaultGym({ defaultGymRequest: { gymId } }),
  })
}
