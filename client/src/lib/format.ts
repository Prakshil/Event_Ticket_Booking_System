/**
 * Presentation helpers. Money and time are formatted in exactly one place so the rest of
 * the UI never guesses a currency or a date format.
 */

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/** Money is an integer number of rupees end to end; this is the only place a symbol appears. */
export function formatINR(amount: number): string {
  return inr.format(amount)
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'short' })
const dayFormatter = new Intl.DateTimeFormat('en-IN', { day: '2-digit' })
const weekdayFormatter = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })
const timeFormatter = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

/** Renders the viewer's local time; the API always speaks UTC ISO-8601. */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso))
}

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso))
}

/** Breaks an ISO timestamp into calendar-badge parts so ticket cards stay scannable. */
export function formatDateParts(iso: string): {
  month: string
  day: string
  weekday: string
  time: string
} {
  const date = new Date(iso)
  return {
    month: monthFormatter.format(date).toUpperCase(),
    day: dayFormatter.format(date),
    weekday: weekdayFormatter.format(date),
    time: timeFormatter.format(date),
  }
}

/**
 * The server refuses past events with 409, but the UI also needs to disable the button
 * *before* the request. Comparing timestamps keeps the two checks independent.
 */
export function hasStarted(iso: string, now: number = Date.now()): boolean {
  return new Date(iso).getTime() <= now
}

/**
 * `<input type="datetime-local">` speaks local wall-clock time ("2026-12-20T18:30"),
 * while the API speaks UTC. These two functions are the only conversion boundary.
 */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, '0')
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T')
}

export function fromDateTimeLocalValue(value: string): string {
  return new Date(value).toISOString()
}

/** Earliest value the create form may offer, so the browser blocks an already-past date. */
export function nowAsDateTimeLocalValue(): string {
  return toDateTimeLocalValue(new Date().toISOString())
}

const CATEGORY_LABELS: Record<string, string> = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sports',
  theatre: 'Theatre',
}

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category
}

/** "1 ticket" / "2 tickets" without pulling in an i18n library. */
export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural
}
