import type { UserDto } from '@api'

// Where the app opens: the walls of the user's default gym, or the gyms list when there is none.
export function defaultGymPath(user: UserDto | null): string {
  return user?.defaultGymId ? `/gyms/${user.defaultGymId}` : '/gyms'
}
