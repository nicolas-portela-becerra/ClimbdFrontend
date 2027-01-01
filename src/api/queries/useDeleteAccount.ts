import { useMutation } from '@tanstack/react-query'
import { usersApi } from '@/api/client'
import { track } from '@/shared/lib/track'

export function useDeleteAccount() {
  return useMutation({
    mutationFn: () => usersApi.deleteCurrentUser(),
    onSuccess: () => track('account_deleted'),
  })
}
