import { model, Schema, Types, type HydratedDocument } from 'mongoose'
import type { EventCategory, EventDoc } from './Event'

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export interface BookingAttrs {
  userId: Types.ObjectId
  eventId: Types.ObjectId
  tickets: number
  unitPrice: number
  totalPrice: number
  bookedAt: Date
  status: BookingStatus
  cancelledAt?: Date
}

const bookingSchema = new Schema<BookingAttrs>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 1 },
    // Copied at booking time: a later price change must not rewrite history.
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: () => new Date() },
    status: { type: String, enum: [...BOOKING_STATUSES], required: true, default: 'confirmed' },
    cancelledAt: { type: Date },
  },
  { timestamps: true },
)

// "My bookings" reads one user's rows newest first; the delete guard asks by event.
bookingSchema.index({ userId: 1, bookedAt: -1 })
bookingSchema.index({ eventId: 1 })

export type BookingDoc = HydratedDocument<BookingAttrs>

/** The event summary the client needs on a booking; no event snapshot is stored. */
export interface PublicBookingEvent {
  id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: string
}

export interface PublicBooking {
  id: string
  tickets: number
  unitPrice: number
  totalPrice: number
  bookedAt: string
  status: BookingStatus
  cancelledAt?: string
  canCancel: boolean
  event: PublicBookingEvent
}

export interface EventBookingAttendee {
  id: string
  attendeeName: string
  tickets: number
  bookedAt: string
  status: BookingStatus
  cancelledAt?: string
}

export function toEventBookingAttendee(
  booking: BookingDoc,
  attendeeName: string,
): EventBookingAttendee {
  return {
    id: booking._id.toString(),
    attendeeName,
    tickets: booking.tickets,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    ...(booking.cancelledAt ? { cancelledAt: booking.cancelledAt.toISOString() } : {}),
  }
}

/**
 * `canCancel` is computed here so the SPA stays dumb: it would otherwise need the
 * server's clock and the current start time to answer "can I still cancel this?".
 */
export function toPublicBooking(
  booking: BookingDoc,
  event: EventDoc,
  now: number = Date.now(),
): PublicBooking {
  return {
    id: booking._id.toString(),
    tickets: booking.tickets,
    unitPrice: booking.unitPrice,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    ...(booking.cancelledAt ? { cancelledAt: booking.cancelledAt.toISOString() } : {}),
    canCancel: booking.status === 'confirmed' && event.dateTime.getTime() > now,
    event: {
      id: event._id.toString(),
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime.toISOString(),
    },
  }
}

export const Booking = model<BookingAttrs>('Booking', bookingSchema)
