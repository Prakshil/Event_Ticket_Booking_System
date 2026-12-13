import type { Event, EventInput, EventPatch } from '../types'
import { apiRequest, type SearchQuery } from './client'

/** Upcoming events only, soonest first — the server decides both, the client just renders. */
export function listEvents(): Promise<Event[]> {
  return apiRequest<Event[]>('/events')
}

export function searchEvents(query: SearchQuery): Promise<Event[]> {
  return apiRequest<Event[]>('/events/search', { query })
}

export function createEvent(input: EventInput): Promise<Event> {
  return apiRequest<Event>('/events', { method: 'POST', body: input })
}

/** Seats are owned by `addSeats`; `EventPatch` makes that impossible to forget. */
export function updateEvent(id: string, patch: EventPatch): Promise<Event> {
  return apiRequest<Event>(`/events/${id}`, { method: 'PUT', body: patch })
}

/** Refused with 409 while any booking exists (cancelled ones included). */
export function deleteEvent(id: string): Promise<void> {
  return apiRequest<void>(`/events/${id}`, { method: 'DELETE' })
}

export function addSeats(id: string, seats: number): Promise<Event> {
  return apiRequest<Event>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } })
}
