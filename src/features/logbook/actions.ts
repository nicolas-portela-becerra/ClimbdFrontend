import type { ParseKeys } from 'i18next'
import { FontGrade, type LogbookEntryDto, type UpdateAscentRequest } from '@api'
import { apiErrorKind } from '@/shared/lib/apiError'

type Key = ParseKeys<'logbook'>

export type AscentFormValues = { climbedOn: string; attempts: string }
export type AscentFormState = {
  fieldErrors: Partial<Record<keyof AscentFormValues, Key>>
  formError?: Key
  values: AscentFormValues
}

// The backend accepts up to 5 minutes ahead (a phone clock that runs fast).
const FUTURE_MARGIN_MS = 5 * 60_000

// The `datetime-local` value ("YYYY-MM-DDTHH:mm") of an instant, in the device's zone.
export function toLocalInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function validateAscent(
  values: AscentFormValues,
  now: Date = new Date(),
): { errors: AscentFormState['fieldErrors']; request: UpdateAscentRequest | null } {
  const errors: AscentFormState['fieldErrors'] = {}
  // A datetime-local value without an offset is read in the device's zone.
  const climbedOn = new Date(values.climbedOn)
  if (!values.climbedOn || Number.isNaN(climbedOn.getTime()))
    errors.climbedOn = 'errors.dateRequired'
  else if (climbedOn.getTime() > now.getTime() + FUTURE_MARGIN_MS)
    errors.climbedOn = 'errors.future'

  const attempts = values.attempts.trim()
  const count = Number(attempts)
  if (attempts && (!/^\d+$/.test(attempts) || count < 1 || count > 999)) {
    errors.attempts = 'errors.attempts'
  }

  if (Object.keys(errors).length > 0) return { errors, request: null }
  // No attempts means "not counted" (never a flash); on an edit it clears the count.
  return { errors, request: attempts ? { climbedOn, attempts: count } : { climbedOn } }
}

export function saveErrorKey(error: unknown): Key {
  switch (apiErrorKind(error)) {
    case 'network':
      return 'errors.network'
    case 'invalid':
      return 'errors.invalid'
    case 'notFound':
      return 'errors.notFound'
    case 'conflict':
      return 'errors.boulderDeleted'
    default:
      return 'errors.unknown'
  }
}

export const UNGRADED = '?'

// One bar per grade from the user's easiest to their hardest graded ascent, empty grades in between
// included; ascents whose setter grade isn't on the scale go to a last "?" bar, shown only when there are any.
export function gradeBars(entries: LogbookEntryDto[]): { grade: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const entry of entries) {
    const grade = entry.grade ?? UNGRADED
    counts.set(grade, (counts.get(grade) ?? 0) + 1)
  }
  const scale = Object.values(FontGrade).map((grade) => ({ grade, count: counts.get(grade) ?? 0 }))
  const first = scale.findIndex((bar) => bar.count > 0)
  const last = scale.findLastIndex((bar) => bar.count > 0)
  const bars = first === -1 ? [] : scale.slice(first, last + 1)
  const ungraded = counts.get(UNGRADED)
  return ungraded ? [...bars, { grade: UNGRADED, count: ungraded }] : bars
}
