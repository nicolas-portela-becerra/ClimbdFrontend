import { useQuery } from '@tanstack/react-query'
import { ascentsApi } from '@/api/client'
import { qk } from '@/api/keys'

// The user's whole logbook (every gym, newest first). Logging, editing and deleting patch it in place.
export function useMyLogbook() {
  return useQuery({
    queryKey: qk.ascents.mine(),
    queryFn: () => ascentsApi.getMyLogbook(),
  })
}
