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
import { formatINR, pluralise } from '../lib/format'
import { useAsyncData } from '../lib/useAsyncData'
import type { Event } from '../types'

export function EventsPage() {
  const [draftFilters, setDraftFilters] = useState<EventFilters>(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState<EventFilters>(EMPTY_FILTERS)
  const [bookingEventSnap, setBookingEventSnap] = useState<Event | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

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
  const activeCount = countActiveFilters(appliedFilters)

  const openSeats = events.reduce((sum, item) => sum + item.seatsAvailable, 0)
  const lowestPrice =
    events.length > 0 ? Math.min(...events.map((item) => item.price)) : null

  function handleSelectCategory(category: string) {
    setNotice(null)
    setDraftFilters((current) => ({ ...current, category }))
    setAppliedFilters((current) => ({ ...current, category }))
  }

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
        `Confirmed ${tickets} ${pluralise(tickets, 'ticket')} for ${booked.name}. View your pass under My bookings.`,
      )
    }

    reload()
  }

  return (
    <div className={pageClass}>
      <div className="flex flex-col justify-between gap-4 border-b border-stone-200/85 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-teal-800">
            Live box office
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Upcoming events
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-stone-600">
            {filtering
              ? 'Showing events matching your active filters.'
              : 'Pick a live show, conference, match, or play and lock in your seats at face value.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
          {loading && data !== null ? (
            <span className="font-medium text-teal-800" role="status">
              Refreshing…
            </span>
          ) : data !== null ? (
            <>
              <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 shadow-2xs">
                <span className="block text-[11px] text-stone-500">Events</span>
                <span className="font-display text-base font-bold tabular-nums text-stone-900">
                  {events.length}
                </span>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 shadow-2xs">
                <span className="block text-[11px] text-stone-500">Seats open</span>
                <span className="font-display text-base font-bold tabular-nums text-stone-900">
                  {openSeats}
                </span>
              </div>
              {lowestPrice !== null ? (
                <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 shadow-2xs">
                  <span className="block text-[11px] text-stone-500">Starting at</span>
                  <span className="font-display text-base font-bold tabular-nums text-stone-900">
                    {formatINR(lowestPrice)}
                  </span>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <div className="mt-6">
        <SearchFilters
          filters={draftFilters}
          appliedCategory={appliedFilters.category}
          onChange={setDraftFilters}
          onSelectCategory={handleSelectCategory}
          onSubmit={handleSearch}
          onClear={handleClear}
          activeCount={activeCount}
          busy={loading}
        />
      </div>

      {notice === null ? null : (
        <div className="mt-5">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      {error === null ? null : (
        <div className="mt-5 space-y-2">
          <Alert tone="error">{error}</Alert>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      <div className="mt-6">
        {loading && data === null ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
