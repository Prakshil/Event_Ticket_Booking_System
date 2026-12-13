import type { Booking, EventBookingAttendee } from '../types'
import { apiRequest } from './client'

/** Takes seats atomically on the server: 409 if the event started or seats ran out. */
export function bookEvent(eventId: string, tickets: number): Promise<Booking> {
  return apiRequest<Booking>(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  })
}

/** Newest first, own bookings only. */
export function listMyBookings(): Promise<Booking[]> {
  return apiRequest<Booking[]>('/bookings/me')
}

/** Admin-only attendee roster for one event, newest first. */
export function listEventBookings(eventId: string): Promise<EventBookingAttendee[]> {
  return apiRequest<EventBookingAttendee[]>(`/events/${eventId}/bookings`)
}

/** Returns seats and flips/reduces the booking server-side; `canCancel` tells us when to offer it. */
export function cancelBooking(bookingId: string, tickets?: number): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
    ...(tickets === undefined ? {} : { body: { tickets } }),
  })
}
