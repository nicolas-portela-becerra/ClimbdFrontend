import { useInfiniteQuery } from '@tanstack/react-query'
import { ascentsApi } from '@/api/client'
import { qk } from '@/api/keys'

export const FLASHES_PAGE_SIZE = 20

export function useMyFlashes() {
  return useInfiniteQuery({
    queryKey: qk.ascents.flashes(),
    queryFn: ({ pageParam }) =>
      ascentsApi.getMyFlashes({ page: pageParam, size: FLASHES_PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.last ? undefined : (lastPage.number ?? 0) + 1),
  })
}
