export const qk = {
  users: {
    deactivated: () => ['users', 'deactivated'] as const,
  },
  gyms: {
    all: ['gyms'] as const,
    list: () => [...qk.gyms.all, 'list'] as const,
    detail: (gymId: number) => [...qk.gyms.all, 'detail', gymId] as const,
    staff: (gymId: number) => [...qk.gyms.all, 'staff', gymId] as const,
  },
  boulders: {
    all: ['boulders'] as const,
    detail: (boulderId: number) => [...qk.boulders.all, 'detail', boulderId] as const,
    byWall: (wallImageId: number) => [...qk.boulders.all, 'wall', wallImageId] as const,
  },
  competitions: {
    all: ['competitions'] as const,
    active: (gymId: number) => [...qk.competitions.all, 'active', gymId] as const,
    boulders: (competitionId: number) =>
      [...qk.competitions.all, 'boulders', competitionId] as const,
    me: (competitionId: number) => [...qk.competitions.all, 'me', competitionId] as const,
    ranking: (competitionId: number) => [...qk.competitions.all, 'ranking', competitionId] as const,
  },
  ascents: {
    all: ['ascents'] as const,
    mine: () => [...qk.ascents.all, 'mine'] as const,
    flashes: () => [...qk.ascents.all, 'flashes'] as const,
  },
  walls: {
    all: ['walls'] as const,
    list: (gymId: number) => [...qk.walls.all, 'list', gymId] as const,
    detail: (wallImageId: number) => [...qk.walls.all, 'detail', wallImageId] as const,
    // version: the photo's uploadedDate (epoch s). Without it the key is a prefix of every version.
    thumbnail: (wallImageId: number, version?: number) =>
      [
        ...qk.walls.all,
        'thumbnail',
        wallImageId,
        ...(version === undefined ? [] : [version]),
      ] as const,
    data: (wallImageId: number) => [...qk.walls.all, 'data', wallImageId] as const,
    original: (wallImageId: number) => [...qk.walls.all, 'original', wallImageId] as const,
    holds: (wallImageId: number) => [...qk.walls.all, 'holds', wallImageId] as const,
  },
}
