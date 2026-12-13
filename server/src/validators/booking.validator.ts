import { z } from 'zod'

/**
 * `z.number()` and not `z.coerce.number()`: a body of `"two"` must be rejected as
 * malformed input, not silently turned into NaN or a number the caller did not send.
 */
export const bookTicketsSchema = z.object({
  tickets: z.number().int('Tickets must be a whole number').min(1, 'Tickets must be at least 1'),
})

/**
 * Optional `tickets` on cancel: omitting it cancels every remaining ticket; supplying a
 * smaller whole number cancels only that many and keeps the rest confirmed.
 */
export const cancelBookingSchema = z.object({
  tickets: z
    .number()
    .int('Tickets must be a whole number')
    .min(1, 'Tickets must be at least 1')
    .optional(),
})

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>
