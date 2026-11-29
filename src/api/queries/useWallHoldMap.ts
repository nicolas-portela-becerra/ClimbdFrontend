import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { WallHoldDto } from '@api'
import { wallHoldsApi } from '@/api/client'
import { qk } from '@/api/keys'

// keepalive requests can carry at most 64 KiB, shared by all of them in flight.
const KEEPALIVE_MAX_BYTES = 60_000

// `fresh`: refetch on mount even if cached (check isFetchedAfterMount before trusting the data).
export function useWallHoldMap(wallImageId: number, enabled = true, fresh = false) {
  return useQuery({
    queryKey: qk.walls.holds(wallImageId),
    queryFn: () => wallHoldsApi.getWallHoldMap({ wallImageId }),
    enabled,
    ...(fresh ? { refetchOnMount: 'always' as const } : {}),
  })
}

// A fresh copy, never the cache: the editor must start from what the server has.
export const fetchWallHoldMap = (queryClient: QueryClient, wallImageId: number) =>
  queryClient.fetchQuery({
    queryKey: qk.walls.holds(wallImageId),
    queryFn: () => wallHoldsApi.getWallHoldMap({ wallImageId }),
    staleTime: 0,
  })

type SaveInput = { holds: WallHoldDto[]; release: boolean }

// `keepalive` lets the request finish after the tab is closed, when the map is small enough for it.
export async function saveWallHoldMap(
  queryClient: QueryClient,
  gymId: number,
  wallImageId: number,
  { holds, release }: SaveInput,
  keepalive = false,
) {
  const fits = JSON.stringify(holds).length < KEEPALIVE_MAX_BYTES
  const map = await wallHoldsApi.saveWallHoldMap(
    { wallImageId, gymId, release, saveWallHoldMapRequest: { holds } },
    keepalive && fits ? { keepalive: true } : undefined,
  )
  queryClient.setQueryData(qk.walls.holds(wallImageId), map)
  return map
}

export function useSaveWallHoldMap(gymId: number, wallImageId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveInput) => saveWallHoldMap(queryClient, gymId, wallImageId, input),
  })
}
