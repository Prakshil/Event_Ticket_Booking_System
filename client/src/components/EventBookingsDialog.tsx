import { useCallback } from 'react'
import { listEventBookings } from '../api/bookings'
import { formatDateTime, pluralise } from '../lib/format'
import { useAsyncData } from '../lib/useAsyncData'
import type { Event, EventBookingAttendee } from '../types'
import { Alert } from './ui/Alert'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Dialog } from './ui/Dialog'
import { EmptyState } from './ui/EmptyState'
import { Skeleton } from './ui/Skeleton'

interface EventBookingsDialogProps {
  event: Event
  onClose: () => void
}

/**
 * Admin-only attendee list for a single event. Shows each attendee's name and booking
 * timestamp along with ticket count and status.
 */
export function EventBookingsDialog({ event, onClose }: EventBookingsDialogProps) {
  const load = useCallback(() => listEventBookings(event.id), [event.id])
  const { data, error, loading, reload } = useAsyncData<EventBookingAttendee[]>(load)

  const bookings = data ?? []
  const confirmedTickets = bookings
    .filter((entry) => entry.status === 'confirmed')
    .reduce((sum, entry) => sum + entry.tickets, 0)

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Bookings · ${event.eventCode}`}
      description={`${event.name} (${formatDateTime(event.dateTime)})`}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {loading && data === null ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : error !== null ? (
        <div className="space-y-3">
          <Alert tone="error">{error}</Alert>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="No attendees have booked tickets for this event yet."
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-medium text-stone-600">
            {bookings.length} {pluralise(bookings.length, 'booking')} · {confirmedTickets}{' '}
            confirmed {pluralise(confirmedTickets, 'ticket')}
          </p>

          <ul className="max-h-80 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50/50">
            {bookings.map((entry) => {
              const cancelled = entry.status === 'cancelled'
              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-stone-900">{entry.attendeeName}</p>
                    <p className="text-xs text-stone-500">
                      Booked {formatDateTime(entry.bookedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold tabular-nums text-stone-700">
                      {entry.tickets} {pluralise(entry.tickets, 'ticket')}
                    </span>
                    <Badge tone={cancelled ? 'neutral' : 'success'}>
                      {cancelled ? 'Cancelled' : 'Confirmed'}
                    </Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Dialog>
  )
}
