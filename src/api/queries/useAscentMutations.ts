import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { LogbookEntryDto, UpdateAscentRequest } from '@api'
import { ascentsApi } from '@/api/client'
import { qk } from '@/api/keys'
import { track } from '@/shared/lib/track'

// Puts a logged or edited row into the logbook, kept in the server's order: newest first, id breaks ties.
export function upsertEntry(list: LogbookEntryDto[], entry: LogbookEntryDto): LogbookEntryDto[] {
  return [...list.filter((row) => row.id !== entry.id), entry].sort(
    (a, b) => b.climbedOn.getTime() - a.climbedOn.getTime() || b.id - a.id,
  )
}

function patchLogbook(
  queryClient: QueryClient,
  patch: (list: LogbookEntryDto[]) => LogbookEntryDto[],
) {
  queryClient.setQueryData<LogbookEntryDto[]>(
    qk.ascents.mine(),
    (current) => current && patch(current),
  )
  // Flashes are derived on the server: any change can add or remove one, so reload from page 0.
  void queryClient.resetQueries({ queryKey: qk.ascents.flashes() })
}

export function useLogAscent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ boulderId, request }: { boulderId: number; request: UpdateAscentRequest }) =>
      ascentsApi.logAscent({ boulderId, logAscentRequest: request }),
    onSuccess: (entry) => {
      track('ascent_logged', { gymId: entry.gymId, grade: entry.grade })
      patchLogbook(queryClient, (list) => upsertEntry(list, entry))
    },
  })
}

export function useUpdateAscent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ascentId, request }: { ascentId: number; request: UpdateAscentRequest }) =>
      ascentsApi.updateAscent({ ascentId, updateAscentRequest: request }),
    onSuccess: (entry) => patchLogbook(queryClient, (list) => upsertEntry(list, entry)),
  })
}

export function useDeleteAscent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ascentId: number) => ascentsApi.deleteAscent({ ascentId }),
    onSuccess: (_result, ascentId) =>
      patchLogbook(queryClient, (list) => list.filter((row) => row.id !== ascentId)),
  })
}
