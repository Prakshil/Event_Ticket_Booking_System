import { z } from 'zod'
import { EVENT_CATEGORIES, EVENT_CODE_PATTERN } from '../models/Event'

/** Trimmed, non-empty text with an upper bound so a hostile body cannot store megabytes. */
const text = (label: string, max = 160) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`)

/**
 * Uppercase and trim happen *before* the pattern check: "nova-2026" names the same event
 * as "NOVA-2026", so the duplicate lookup and the unique index must see one spelling.
 */
const eventCode = z
  .string()
  .transform((value) => value.trim().toUpperCase())
  .pipe(
    z
      .string()
      .min(3, 'Event code must be at least 3 characters')
      .max(24, 'Event code must be at most 24 characters')
      .regex(EVENT_CODE_PATTERN, 'Event code may only contain A-Z, 0-9 and hyphens'),
  )

/**
 * ISO-8601 string in, real `Date` out. Validation and conversion live together so no
 * layer below has to re-parse (and possibly disagree about) the date.
 */
const dateTime = (label: string) =>
  z
    .string()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      `${label} must be a valid ISO-8601 date`,
    )
    .transform((value) => new Date(value))

const futureDateTime = dateTime('dateTime').refine(
  (value) => value.getTime() > Date.now(),
  'dateTime must be in the future',
)

const price = z
  .number()
  .int('Price must be a whole number of rupees')
  .min(0, 'Price cannot be negative')

const seatsAvailable = z
  .number()
  .int('Seats must be a whole number')
  .min(0, 'Seats cannot be negative')

export const createEventSchema = z.object({
  eventCode,
  name: text('Name'),
  venue: text('Venue'),
  // Normalise first, then check: "Concert" is accepted as "concert".
  category: z
    .string()
    .transform((value) => value.trim().toLowerCase())
    .pipe(z.enum(EVENT_CATEGORIES)),
  dateTime: futureDateTime,
  price,
  seatsAvailable,
})

/**
 * Partial by design. `seatsAvailable` is omitted rather than left optional:
 * `POST /:id/add-seats` owns that number, so a stray key in a PUT body is dropped
 * (Zod strips unknown keys) instead of silently rewriting inventory.
 */
export const updateEventSchema = createEventSchema.partial().omit({ seatsAvailable: true })

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Seats must be at least 1'),
})

/** An empty filter field (`?name=`) means "not filtering", not "filter by empty string". */
const blankToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const optionalText = z.preprocess(
  blankToUndefined,
  // Bounded: an unbounded search string is a cheap way to make the database work hard.
  z.string().trim().min(1).max(160, 'must be at most 160 characters').optional(),
)

const optionalRupiah = z.preprocess(
  blankToUndefined,
  z.coerce
    .number()
    .int('must be a whole number of rupees')
    .min(0, 'cannot be negative')
    .optional(),
)

const optionalCategory = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim().toLowerCase() : undefined,
  z.enum(EVENT_CATEGORIES).optional(),
)

/**
 * A bare `YYYY-MM-DD` covers a whole day. `dateTo` becomes the last millisecond of that
 * day in UTC, otherwise "to 20 December" would exclude everything on the 20th.
 */
function normaliseQueryDate(value: unknown, endOfDay: boolean): unknown {
  if (typeof value !== 'string') return value

  const trimmed = value.trim()
  if (trimmed === '') return undefined
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed

  return `${trimmed}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
}

const optionalDate = (label: string, endOfDay: boolean) =>
  z.preprocess(
    (value) => normaliseQueryDate(value, endOfDay),
    dateTime(label).optional(),
  )

export const eventSearchSchema = z.object({
  name: optionalText,
  venue: optionalText,
  category: optionalCategory,
  priceMin: optionalRupiah,
  priceMax: optionalRupiah,
  dateFrom: optionalDate('dateFrom', false),
  dateTo: optionalDate('dateTo', true),
})

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
export type AddSeatsInput = z.infer<typeof addSeatsSchema>
export type EventSearchQuery = z.infer<typeof eventSearchSchema>
