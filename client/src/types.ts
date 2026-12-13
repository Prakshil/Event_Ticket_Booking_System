export type Role = 'user' | 'admin'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

/** Exactly what `POST /auth/login` and `POST /auth/register` return. */
export interface AuthSession {
  token: string
  user: User
}

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const
export type EventCategory = (typeof EVENT_CATEGORIES)[number]

/** Mirrors `toPublicEvent` on the server; `soldOut` is derived there, never sent by us. */
export interface Event {
  id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: string
  price: number
  seatsAvailable: number
  soldOut: boolean
}

export interface EventInput {
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: string
  price: number
  seatsAvailable: number
}

/**
 * `PUT /events/:id` never changes seats — that is what `add-seats` is for. Encoding
 * that in the type stops the client from sending a field the API would silently drop.
 */
export type EventPatch = Partial<Omit<EventInput, 'seatsAvailable'>>

export type BookingStatus = 'confirmed' | 'cancelled'

export interface BookingEvent {
  id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: string
}

/** Mirrors `toPublicBooking`; `canCancel` is computed by the server, not by us. */
export interface Booking {
  id: string
  tickets: number
  unitPrice: number
  totalPrice: number
  bookedAt: string
  status: BookingStatus
  cancelledAt?: string
  canCancel: boolean
  event: BookingEvent
}

/** Admin attendee roster entry returned by `GET /events/:id/bookings`. */
export interface EventBookingAttendee {
  id: string
  attendeeName: string
  tickets: number
  bookedAt: string
  status: BookingStatus
  cancelledAt?: string
}
