import { useCallback, useMemo, useState } from 'react'
import { listEvents, searchEvents } from '../api/events'
import { BookingDialog } from '../components/BookingDialog'
import { EventCard } from '../components/EventCard'
import { SearchFilters } from '../components/SearchFilters'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { EventCardSkeleton } from '../components/ui/Skeleton'
import { pageClass } from '../components/ui/styles'
import {
  EMPTY_FILTERS,
  countActiveFilters,
  toSearchQuery,
  type EventFilters,
} from '../lib/filters'
import { pluralise } from '../lib/format'
import { useAsyncData } from '../lib/useAsyncData'
import type { Event } from '../types'

export function EventsPage() {
  const [draftFilters, setDraftFilters] = useState<EventFilters>(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState<EventFilters>(EMPTY_FILTERS)
  const [bookingEventSnap, setBookingEventSnap] = useState<Event | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // The applied filters drive the request; the draft only changes as the user types, so a
  // search happens on submit rather than on every keystroke.
  const query = useMemo(() => toSearchQuery(appliedFilters), [appliedFilters])
  const filtering = Object.keys(query).length > 0

  const load = useCallback(
    () => (filtering ? searchEvents(query) : listEvents()),
    [filtering, query],
  )

  const { data, error, loading, reload } = useAsyncData<Event[]>(load)

  const events = data ?? []
  // Keep the open dialog synced with refreshed seat counts, while preserving the snapshot
  // if a reload drops the event (e.g., it just started) so the 409 message stays visible.
  const bookingEvent =
    bookingEventSnap === null
      ? null
      : (events.find((item) => item.id === bookingEventSnap.id) ?? bookingEventSnap)
  // Counted from what is actually applied, so Clear stays usable after a filter is edited.
  const activeCount = countActiveFilters(appliedFilters)

  function handleSearch() {
    setNotice(null)
    setAppliedFilters(draftFilters)
  }

  function handleClear() {
    setNotice(null)
    setDraftFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
  }

  function handleBooked(tickets: number) {
    const booked = bookingEvent
    setBookingEventSnap(null)

    if (booked !== null) {
      setNotice(
        `Booked ${tickets} ${pluralise(tickets, 'ticket')} for ${booked.name}. They are waiting under My bookings.`,
      )
    }

    // Seats changed on the server, so the cards must be re-read instead of patched locally.
    reload()
  }

  return (
    <div className={pageClass}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Upcoming events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {filtering
              ? 'Results match your filters.'
              : 'Every event that has not started yet, soonest first.'}
          </p>
        </div>
        {loading && data !== null ? (
          <span className="text-xs font-medium text-slate-500" role="status">
            Updating…
          </span>
        ) : null}
      </div>

      <div className="mt-6">
        <SearchFilters
          filters={draftFilters}
          onChange={setDraftFilters}
          onSubmit={handleSearch}
          onClear={handleClear}
          activeCount={activeCount}
          busy={loading}
        />
      </div>

      {notice === null ? null : (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      {error === null ? null : (
        <div className="mt-4 space-y-2">
          <Alert tone="error">{error}</Alert>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      <div className="mt-6">
        {loading && data === null ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <EventCardSkeleton />
            <EventCardSkeleton />
            <EventCardSkeleton />
          </ul>
        ) : events.length === 0 ? (
          <EmptyState
            title={filtering ? 'No events match those filters' : 'No upcoming events yet'}
            description={
              filtering
                ? 'Try a broader date range or clear a filter. Only events that have not started are listed.'
                : 'Once an administrator publishes an event it will appear here.'
            }
            action={
              filtering ? (
                <Button variant="secondary" onClick={handleClear}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setBookingEventSnap} />
            ))}
          </ul>
        )}
      </div>

      {bookingEvent === null ? null : (
        <BookingDialog
          event={bookingEvent}
          onClose={() => setBookingEventSnap(null)}
          onBooked={handleBooked}
          onRefresh={reload}
        />
      )}
    </div>
  )
}
