// Date & time helpers for the weekly time tracker.
// Weeks run Sunday → Saturday. Dates are handled as local-time ISO "YYYY-MM-DD"
// strings so there are no timezone-offset surprises (no UTC conversion).

const DAY_MS = 24 * 60 * 60 * 1000

/** Format a Date as a local "YYYY-MM-DD" string (no UTC shift). */
export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Parse a "YYYY-MM-DD" string into a local Date at midnight. */
export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Today as a "YYYY-MM-DD" string. */
export function todayISO(): string {
  return toISODate(new Date())
}

/** The Sunday (week start) for the week containing `iso`, as "YYYY-MM-DD". */
export function weekStartFor(iso: string): string {
  const d = fromISODate(iso)
  d.setDate(d.getDate() - d.getDay()) // getDay(): 0 = Sunday
  return toISODate(d)
}

/** Add `n` days to an ISO date string. */
export function addDays(iso: string, n: number): string {
  const d = fromISODate(iso)
  d.setTime(d.getTime() + n * DAY_MS)
  return toISODate(d)
}

/** The seven ISO dates Sun..Sat for the week starting at `weekStart`. */
export function weekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Sunday" etc. */
export function weekdayName(iso: string): string {
  return WEEKDAY_NAMES[fromISODate(iso).getDay()]
}

/** "Jun 8" */
export function shortDate(iso: string): string {
  const d = fromISODate(iso)
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`
}

/** Human range label for a week, e.g. "Jun 7 – 13, 2026" or "Jun 28 – Jul 4, 2026". */
export function weekRangeLabel(weekStart: string): string {
  const start = fromISODate(weekStart)
  const end = fromISODate(addDays(weekStart, 6))
  const startStr = `${MONTH_NAMES[start.getMonth()]} ${start.getDate()}`
  const endStr =
    start.getMonth() === end.getMonth()
      ? `${end.getDate()}`
      : `${MONTH_NAMES[end.getMonth()]} ${end.getDate()}`
  return `${startStr} – ${endStr}, ${end.getFullYear()}`
}

/** Format minutes-from-midnight as "9:00 AM". */
export function formatTime(minutes: number): string {
  const h24 = Math.floor(minutes / 60)
  const m = minutes % 60
  const period = h24 < 12 ? 'AM' : 'PM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${String(m).padStart(2, '0')} ${period}`
}

/** Format a duration in minutes as "30m", "1h", "1h 30m". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

/** All 48 half-hour start slots in a day, as {value, label}. */
export function startTimeOptions(): { value: number; label: string }[] {
  return Array.from({ length: 48 }, (_, i) => {
    const v = i * 30
    return { value: v, label: formatTime(v) }
  })
}

/**
 * Duration options (30m … up to the end of the day) given a start time,
 * so a duration can never run past midnight.
 */
export function durationOptions(startMinutes: number): { value: number; label: string }[] {
  const maxDuration = 24 * 60 - startMinutes
  const opts: { value: number; label: string }[] = []
  for (let v = 30; v <= maxDuration; v += 30) {
    opts.push({ value: v, label: formatDuration(v) })
  }
  return opts
}
